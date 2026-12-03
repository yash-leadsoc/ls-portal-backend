// const Checklist = require('../models/Checklist');
// const { bumpStreak } = require('../utils/streak');
// const ChecklistResponse = require('../models/ChecklistResponse');
// const Document = require('../models/Document');
// const { logAudit } = require('../utils/audit');


// const preserveChecklistItemIds = (existingItems, incomingItems) => {
//   const existingById = new Map(
//     existingItems.map(item => [String(item._id), item])
//   );

//   return incomingItems.map((item, index) => {
//     const existing = item._id
//       ? existingById.get(String(item._id))
//       : null;

//     return {
//       ...(existing ? { _id: existing._id } : {}),
//       text: item.text,
//       category: item.category || 'tool',
//       section: item.section || '',
//       code: item.code || '',
//       topic: item.topic || '',
//       order: item.order != null ? item.order : index,
//     };
//   });
// };

// exports.create = async (req, res) => {
//   try {
//     const { title, domainId, items } = req.body;
//     if (!domainId) return res.status(400).json({ message: 'Domain is required' });

//     const existing = await Checklist.findOne({ domain: domainId, active: true });
//     if (existing) return res.status(409).json({ message: 'This domain already has a checklist' });

//     const checklist = await Checklist.create({
//       title,
//       domain: domainId,
//       document: null,
//       items: items.map((it, i) => ({
//         text: it.text,
//         category: it.category || 'tool',
//         section: it.section || '',
//         code: it.code || '',
//         topic: it.topic || '',
//         order: it.order != null ? it.order : i,
//       })),
//       createdBy: req.user._id,
//     });

//     await logAudit(req, {
//       action: 'create', entity: 'checklist',
//       entityId: checklist._id, entityLabel: checklist.title,
//     });

//     res.status(201).json({ checklist });
//   } catch (err) {
//     res.status(500).json({ message: 'Could not create checklist' });
//   }
// };

// exports.checklistForDomain = async (req, res) => {
//   const checklist = await Checklist.findOne({ domain: req.params.domainId, active: true });
//   res.json({ checklist: checklist || null });
// };



// exports.updateChecklist = async (req, res) => {
//   const checklist = await Checklist.findById(req.params.id);
//   if (!checklist) return res.status(404).json({ message: 'Checklist not found' });
//   if (req.body.title != null) checklist.title = req.body.title;
//   if (Array.isArray(req.body.items)) {
//     checklist.items = req.body.items.map((it, i) => ({
//       text: it.text,
//       category: it.category || 'tool',
//       section: it.section || '',
//       code: it.code || '',
//       topic: it.topic || '',
//       order: it.order != null ? it.order : i,
//     }));
//   }
//   await checklist.save();
//   res.json({ checklist });
// };

// exports.deleteChecklist = async (req, res) => {
//   const checklist = await Checklist.findById(req.params.id);
//   if (!checklist) return res.status(404).json({ message: 'Checklist not found' });
//   await checklist.deleteOne();

//    await logAudit(req, {
//     action: 'delete', entity: 'checklist',
//     entityId: checklist._id, entityLabel: checklist.title,
//   });

//   res.json({ message: 'Checklist deleted' });
// };

// exports.listByDocument = async (req, res) => {
//   const checklists = await Checklist.find({ document: req.params.documentId, active: true }).sort({
//     createdAt: 1,
//   });
//   res.json({ checklists });
// };

// exports.getOne = async (req, res) => {
//   const checklist = await Checklist.findById(req.params.id);
//   if (!checklist) return res.status(404).json({ message: 'Checklist not found' });
//   res.json({ checklist });
// };

// exports.update = async (req, res) => {
//   const checklist = await Checklist.findById(req.params.id);
//   if (!checklist) return res.status(404).json({ message: 'Checklist not found' });
//   if (req.user.role !== 'admin' && String(checklist.createdBy) !== String(req.user._id)) {
//     return res.status(403).json({ message: 'Forbidden' });
//   }
//   if (req.body.title) checklist.title = req.body.title;
//   if (Array.isArray(req.body.items)) {
//     checklist.items = req.body.items.map((it, i) => ({
//       text: it.text,
//       category: it.category || 'tool',
//       section: it.section || '',
//       code: it.code || '',
//       topic: it.topic || '',
//       order: it.order != null ? it.order : i,
//     }));
//   }
//   await checklist.save();
//   res.json({ checklist });
// };

// exports.remove = async (req, res) => {
//   const checklist = await Checklist.findById(req.params.id);
//   if (!checklist) return res.status(404).json({ message: 'Checklist not found' });
//   if (req.user.role !== 'admin' && String(checklist.createdBy) !== String(req.user._id)) {
//     return res.status(403).json({ message: 'Forbidden' });
//   }
//   checklist.active = false;
//   await checklist.save();
//   res.json({ message: 'Checklist archived' });
// };

// exports.myResponse = async (req, res) => {
//   const checklist = await Checklist.findById(req.params.id);
//   if (!checklist) return res.status(404).json({ message: 'Checklist not found' });
//   let response = await ChecklistResponse.findOne({
//     checklist: checklist._id,
//     employee: req.user._id,
//   });
//   if (!response) {
//     response = { checklist: checklist._id, employee: req.user._id, responses: [] };
//   }
//   res.json({ checklist, response });
// };

// exports.saveResponse = async (req, res) => {
//   const checklist = await Checklist.findById(req.params.id);
//   if (!checklist) return res.status(404).json({ message: 'Checklist not found' });
//   const { responses } = req.body;
//   if (!Array.isArray(responses)) return res.status(400).json({ message: 'responses array required' });

//   const saved = await ChecklistResponse.findOneAndUpdate(
//     { checklist: checklist._id, employee: req.user._id },
//     { $set: { responses } },
//     { upsert: true, new: true }
//   );
//   bumpStreak(req.user._id);
//     res.json({ response: saved });
// };

// exports.updateChecklist = async (req, res) => {
//   try {
//     const checklist = await Checklist.findById(req.params.id);
//     if (!checklist) return res.status(404).json({ message: 'Checklist not found' });

//     if (req.body.title != null) checklist.title = req.body.title;
//     if (Array.isArray(req.body.items)) {
//       checklist.items = req.body.items.map((it, i) => ({
//         text: it.text,
//         category: it.category || 'tool',
//         section: it.section || '',
//         code: it.code || '',
//         topic: it.topic || '',
//         order: it.order != null ? it.order : i,
//       }));
//     }
//     await checklist.save();
//     await logAudit(req, {
//         action: 'update', entity: 'checklist',
//         entityId: checklist._id, entityLabel: checklist.title,
//       });
//     res.json({ checklist });
//   } catch (e) {
//     res.status(500).json({ message: 'Could not update checklist' });
//   }
// };



const Checklist = require('../models/Checklist');
const { bumpStreak } = require('../utils/streak');
const ChecklistResponse = require('../models/ChecklistResponse');
const Document = require('../models/Document');
const { logAudit } = require('../utils/audit');

// Preserve existing checklist item IDs during updates.
const preserveChecklistItemIds = (existingItems = [], incomingItems = []) => {
  const existingById = new Map(
    existingItems.map(item => [String(item._id), item])
  );

  return incomingItems.map((item, index) => {
    const existing = item._id
      ? existingById.get(String(item._id))
      : null;

    return {
      ...(existing ? { _id: existing._id } : {}),
      text: item.text,
      category: item.category || 'tool',
      section: item.section || '',
      code: item.code || '',
      topic: item.topic || '',
      order: item.order != null ? item.order : index,
    };
  });
};

// CREATE CHECKLIST
exports.create = async (req, res) => {
  try {
    const { title, domainId, items = [] } = req.body;

    if (!domainId) {
      return res.status(400).json({
        message: 'Domain is required'
      });
    }

    const existing = await Checklist.findOne({
      domain: domainId,
      active: true
    });

    if (existing) {
      return res.status(409).json({
        message: 'This domain already has a checklist'
      });
    }

    const checklist = await Checklist.create({
      title,
      domain: domainId,
      document: null,
      items: preserveChecklistItemIds([], items),
      createdBy: req.user._id,
    });

    await logAudit(req, {
      action: 'create',
      entity: 'checklist',
      entityId: checklist._id,
      entityLabel: checklist.title,
    });

    res.status(201).json({ checklist });
  } catch (err) {
    console.error('Create checklist error:', err);
    res.status(500).json({
      message: 'Could not create checklist'
    });
  }
};

// GET CHECKLIST BY DOMAIN
exports.checklistForDomain = async (req, res) => {
  try {
    const checklist = await Checklist.findOne({
      domain: req.params.domainId,
      active: true
    });

    res.json({ checklist: checklist || null });
  } catch (err) {
    res.status(500).json({
      message: 'Could not fetch checklist'
    });
  }
};

// LIST CHECKLISTS BY DOCUMENT
exports.listByDocument = async (req, res) => {
  try {
    const checklists = await Checklist.find({
      document: req.params.documentId,
      active: true
    }).sort({ createdAt: 1 });

    res.json({ checklists });
  } catch (err) {
    res.status(500).json({
      message: 'Could not fetch checklists'
    });
  }
};

// GET ONE CHECKLIST
exports.getOne = async (req, res) => {
  try {
    const checklist = await Checklist.findById(req.params.id);

    if (!checklist) {
      return res.status(404).json({
        message: 'Checklist not found'
      });
    }

    res.json({ checklist });
  } catch (err) {
    res.status(500).json({
      message: 'Could not fetch checklist'
    });
  }
};

// UPDATE CHECKLIST
// Keep only ONE updateChecklist function.
exports.updateChecklist = async (req, res) => {
  try {
    const checklist = await Checklist.findById(req.params.id);

    if (!checklist) {
      return res.status(404).json({
        message: 'Checklist not found'
      });
    }

    if (
      req.user.role !== 'admin' &&
      String(checklist.createdBy) !== String(req.user._id)
    ) {
      return res.status(403).json({
        message: 'Forbidden'
      });
    }

    if (req.body.title != null) {
      checklist.title = req.body.title;
    }

    if (Array.isArray(req.body.items)) {
      checklist.items = preserveChecklistItemIds(
        checklist.items,
        req.body.items
      );
    }

    await checklist.save();

    await logAudit(req, {
      action: 'update',
      entity: 'checklist',
      entityId: checklist._id,
      entityLabel: checklist.title,
    });

    res.json({ checklist });
  } catch (err) {
    console.error('Update checklist error:', err);
    res.status(500).json({
      message: 'Could not update checklist'
    });
  }
};

// Alias for existing routes using exports.update.
exports.update = exports.updateChecklist;

// DELETE CHECKLIST
exports.deleteChecklist = async (req, res) => {
  try {
    const checklist = await Checklist.findById(req.params.id);

    if (!checklist) {
      return res.status(404).json({
        message: 'Checklist not found'
      });
    }

    await checklist.deleteOne();

    await logAudit(req, {
      action: 'delete',
      entity: 'checklist',
      entityId: checklist._id,
      entityLabel: checklist.title,
    });

    res.json({ message: 'Checklist deleted' });
  } catch (err) {
    console.error('Delete checklist error:', err);
    res.status(500).json({
      message: 'Could not delete checklist'
    });
  }
};

// ARCHIVE CHECKLIST
exports.remove = async (req, res) => {
  try {
    const checklist = await Checklist.findById(req.params.id);

    if (!checklist) {
      return res.status(404).json({
        message: 'Checklist not found'
      });
    }

    if (
      req.user.role !== 'admin' &&
      String(checklist.createdBy) !== String(req.user._id)
    ) {
      return res.status(403).json({
        message: 'Forbidden'
      });
    }

    checklist.active = false;
    await checklist.save();

    res.json({ message: 'Checklist archived' });
  } catch (err) {
    res.status(500).json({
      message: 'Could not archive checklist'
    });
  }
};

// GET EMPLOYEE RESPONSE
exports.myResponse = async (req, res) => {
  try {
    const checklist = await Checklist.findById(req.params.id);

    if (!checklist) {
      return res.status(404).json({
        message: 'Checklist not found'
      });
    }

    let response = await ChecklistResponse.findOne({
      checklist: checklist._id,
      employee: req.user._id,
    });

    if (!response) {
      response = {
        checklist: checklist._id,
        employee: req.user._id,
        responses: []
      };
    }

    res.json({ checklist, response });
  } catch (err) {
    res.status(500).json({
      message: 'Could not fetch checklist response'
    });
  }
};

// SAVE EMPLOYEE RESPONSE WITHOUT DELETING OLD RESPONSES
exports.saveResponse = async (req, res) => {
  try {
    const checklist = await Checklist.findById(req.params.id);

    if (!checklist) {
      return res.status(404).json({
        message: 'Checklist not found'
      });
    }

    const { responses } = req.body;

    if (!Array.isArray(responses)) {
      return res.status(400).json({
        message: 'responses array required'
      });
    }

    const saved = await ChecklistResponse.findOneAndUpdate(
      {
        checklist: checklist._id,
        employee: req.user._id
      },
      {
        $setOnInsert: {
          checklist: checklist._id,
          employee: req.user._id,
          responses: []
        }
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true
      }
    );

    // Merge responses by item ID.
    const responseMap = new Map(
      (saved.responses || []).map(item => [
        String(item.item),
        item
      ])
    );

    for (const item of responses) {
      if (!item.item) continue;

      const itemId = String(item.item);

      const previous = responseMap.get(itemId) || {};

      responseMap.set(itemId, {
        ...previous,
        ...item,
        item: item.item
      });
    }

    saved.responses = Array.from(responseMap.values());

    await saved.save();

    await bumpStreak(req.user._id);

    res.json({ response: saved });
  } catch (err) {
    console.error('Save checklist response error:', err);
    res.status(500).json({
      message: 'Could not save checklist response'
    });
  }
};
