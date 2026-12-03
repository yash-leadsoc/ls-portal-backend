const Domain = require("../models/Domain");
const { logAudit } = require("../utils/audit");
const { buOf, seesAll, ownerScope, contentFilter } = require("../utils/scope");
const { moveToTrash, archiveToTrash } = require("../utils/trash");
const Category = require("../models/Category");

const User = require("../models/User");
// exports.list = async (req, res) => {
//   try {
//     const q = { active: true };
//     if (!seesAll(req.user)) q.businessUnit = contentFilter(req.user);
//     const domains = await Domain.find(q).populate('category', 'name').sort({ name: 1 });

//     if (
//       req.user.role === 'admin' ||
//       req.user.role === 'cto' ||
//       req.user.role === 'bu' ||
//       req.user.role === 'manager'
//     ) {
//       return res.json({
//         domains: domains.map((domain) => {
//           const o = domain.toObject();
//           return { ...o, categoryName: o.category?.name || null, category: o.category?._id || o.category || null, assigned: true };
//         }),
//       });
//     }

//     const assignedDomainIds = (
//       req.user.assignedDomains || []
//     ).map((domain) =>
//       String(domain?._id || domain)
//     );

//     const result = domains.map((domain) => {
//       const o = domain.toObject();
//       return {
//         ...o,
//         categoryName: o.category?.name || null,
//         category: o.category?._id || o.category || null,
//         assigned: assignedDomainIds.includes(String(domain._id)),
//       };
//     });

//     return res.json({
//       domains: result,
//     });
//   } catch (error) {
//     return res.status(500).json({
//       message: 'Failed to load domains',
//     });
//   }
// };

// exports.list = async (req, res) => {
//   try {
//     // ids of domains explicitly assigned to this user (employees)
//     const assignedDomainIds = (req.user.assignedDomains || []).map((domain) =>
//       String(domain?._id || domain),
//     );

//     const q = { active: true };

//     if (
//   !seesAll(req.user) &&
//   req.user.role !== "trainer" &&
//   req.user.trainerAccess !== true
// ) {
//       const scopeCond = { businessUnit: contentFilter(req.user) };

//       if (req.user.role === "employee" && assignedDomainIds.length) {
//         // BU-scoped domains OR any domain explicitly assigned to the employee
//         q.$or = [scopeCond, { _id: { $in: assignedDomainIds } }];
//       } else {
//         q.businessUnit = scopeCond.businessUnit;
//       }
//     }

//     const domains = await Domain.find(q)
//       .populate("category", "name")
//       .sort({ name: 1 });

//     if (
//       req.user.role === "admin" ||
//       req.user.role === "cto" ||
//       req.user.role === "bu" ||
//       req.user.role === "manager" ||
//       req.user.role === "trainer" ||
//       req.user.trainerAccess === true
//     ) {
//       return res.json({
//         domains: domains.map((domain) => {
//           const o = domain.toObject();
//           return {
//             ...o,
//             categoryName: o.category?.name || null,
//             category: o.category?._id || o.category || null,
//             assigned: true,
//           };
//         }),
//       });
//     }

//     const result = domains.map((domain) => {
//       const o = domain.toObject();
//       return {
//         ...o,
//         categoryName: o.category?.name || null,
//         category: o.category?._id || o.category || null,
//         assigned: assignedDomainIds.includes(String(domain._id)),
//       };
//     });

//     return res.json({
//       domains: result,
//     });
//   } catch (error) {
//     return res.status(500).json({
//       message: "Failed to load domains",
//     });
//   }
// };

exports.list = async (req, res) => {
  try {
    const user = req.user;

    const assignedDomainIds = (user.assignedDomains || []).map((domain) =>
      String(domain?._id || domain),
    );

    // ADMIN AND CTO: All domains
    if (seesAll(user)) {
      const domains = await Domain.find({ active: true })
        .populate("category", "name")
        .sort({ name: 1 });

      return res.json({
        domains: domains.map((domain) => {
          const o = domain.toObject();
          return {
            ...o,
            categoryName: o.category?.name || null,
            category: o.category?._id || o.category || null,
            assigned: true,
          };
        }),
      });
    }

    // TRAINER VIEW: Only domains mapped to the trainer's MAIN category
    if (user.$locals?.viewingAs === "trainer") {
      const originalUser = req.actor || user;

      // Find the trainer's BU
      const bu = originalUser.businessUnit
        ? await User.findById(originalUser.businessUnit).select("category")
        : null;

      if (!bu?.category) {
        return res.json({ domains: [] });
      }

      // Resolve the main category.
      // If BU category is a subcategory, use its parent.
      const buCategory = await Category.findById(bu.category).select(
        "_id parent name",
      );

      if (!buCategory) {
        return res.json({ domains: [] });
      }

      const mainCategoryId = buCategory.parent || buCategory._id;

      const domains = await Domain.find({
        active: true,
        category: mainCategoryId,
      })
        .populate("category", "name")
        .sort({ name: 1 });

      return res.json({
        domains: domains.map((domain) => {
          const o = domain.toObject();

          return {
            ...o,
            categoryName: o.category?.name || null,
            category: o.category?._id || o.category || null,
            assigned: true,
          };
        }),
      });
    }

    // NORMAL BU / MANAGER / EMPLOYEE ACCESS
    const q = { active: true };

    const scopeCond = { businessUnit: contentFilter(user) };

    if (user.role === "employee" && assignedDomainIds.length) {
      q.$or = [scopeCond, { _id: { $in: assignedDomainIds } }];
    } else {
      q.businessUnit = scopeCond.businessUnit;
    }

    const domains = await Domain.find(q)
      .populate("category", "name")
      .populate("createdBy", "name employeeCode")
      .sort({ name: 1 });

    if (user.role === "bu" || user.role === "manager") {
      return res.json({
        domains: domains.map((domain) => {
          const o = domain.toObject();

          return {
            ...o,
            categoryName: o.category?.name || null,
            category: o.category?._id || o.category || null,
            assigned: true,
          };
        }),
      });
    }

    return res.json({
      domains: domains.map((domain) => {
        const o = domain.toObject();

        return {
          ...o,
          categoryName: o.category?.name || null,
          category: o.category?._id || o.category || null,
          assigned: assignedDomainIds.includes(String(domain._id)),
        };
      }),
    });
  } catch (error) {
    console.error("List domains error:", error);
    return res.status(500).json({
      message: "Failed to load domains",
    });
  }
};

exports.create = async (req, res) => {
  try {
    const { key, name, description, icon } = req.body;
    if (!key || !name)
      return res.status(400).json({ message: "key and name are required" });
    const exists = await Domain.findOne({ key: key.toLowerCase() });
    if (exists)
      return res.status(409).json({ message: "Domain key already exists" });
    const { businessUnit, category } = await ownerScope(
      req.user,
      req.body && req.body.businessUnit,
    );
    const domain = await Domain.create({
      key: key.toLowerCase(),
      name,
      description: description || "",
      icon: icon || "📘",
      createdBy: req.user._id,
      businessUnit,
      category,
    });
    await logAudit(req, {
      action: "create",
      entity: "domain",
      entityId: domain._id,
      entityLabel: domain.name,
    });
    res.status(201).json({ domain });
  } catch (err) {
    res.status(500).json({ message: "Could not create domain" });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { key, name, description, icon, category } = req.body;

    const domain = await Domain.findById(id);

    if (!domain || !domain.active) {
      return res.status(404).json({ message: "Domain not found" });
    }

    if (key !== undefined) {
      const normalizedKey = String(key).trim().toLowerCase();

      if (!normalizedKey) {
        return res.status(400).json({ message: "Domain key is required" });
      }

      const duplicate = await Domain.findOne({
        key: normalizedKey,
        _id: { $ne: domain._id },
      });

      if (duplicate) {
        return res.status(409).json({ message: "Domain key already exists" });
      }

      domain.key = normalizedKey;
    }

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: "Domain name is required" });
      }
      domain.name = String(name).trim();
    }

    if (description !== undefined) {
      domain.description = String(description).trim();
    }

    if (icon !== undefined) {
      domain.icon = String(icon).trim() || "📘";
    }

    // Only admin can change the main BU category.
    if (category !== undefined) {
      if (req.user.role !== "admin") {
        return res.status(403).json({
          message: "Only admin can change the domain category",
        });
      }

      const selectedCategory = await Category.findOne({
        _id: category,
        active: true,
        parent: null,
      });

      if (!selectedCategory) {
        return res.status(400).json({
          message: "Please select a valid main category",
        });
      }

      domain.category = selectedCategory._id;
    }

    await domain.save();

    await logAudit(req, {
      action: "update",
      entity: "domain",
      entityId: domain._id,
      entityLabel: domain.name,
    });

    const updated = await Domain.findById(domain._id).populate(
      "category",
      "name",
    );

    return res.json({ domain: updated });
  } catch (err) {
    console.error("Update domain error:", err);
    return res.status(500).json({ message: "Could not update domain" });
  }
};

exports.remove = async (req, res) => {
  const domain = await Domain.findByIdAndUpdate(
    req.params.id,
    { active: false },
    { new: true },
  );
  if (!domain) return res.status(404).json({ message: "Domain not found" });
  res.json({ message: "Domain archived" });
};

exports.deleteDomain = async (req, res) => {
  const domain = await Domain.findById(req.params.id);
  if (!domain) return res.status(404).json({ message: "Domain not found" });
  domain.active = false;
  await domain.save();
  await archiveToTrash(req, {
    entity: "domain",
    label: domain.name || "Domain",
    model: "Domain",
    id: domain._id,
  });
  await logAudit(req, {
    action: "delete",
    entity: "domain",
    entityId: domain._id,
    entityLabel: domain.name,
  });
  res.json({
    message:
      "Domain moved to Recycle Bin. An admin can restore it within 30 days.",
  });
};
