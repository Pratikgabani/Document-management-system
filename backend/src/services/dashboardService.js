const Category = require('../models/Category');
const Document = require('../models/Document');
const { toDocumentDTO } = require('./documentService');

/**
 * Aggregates live dashboard statistics from MongoDB collections.
 */
const getDashboardStats = async () => {
  const now = new Date();
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  const [
    totalDocuments,
    documentsThisMonth,
    totalCategories,
    storageAggregation,
    recentDocs,
    categoryDistribution,
  ] = await Promise.all([
    Document.countDocuments(),
    Document.countDocuments({ uploadedAt: { $gte: startOfMonth } }),
    Category.countDocuments(),
    Document.aggregate([
      {
        $group: {
          _id: null,
          totalSize: { $sum: '$fileSize' },
        },
      },
    ]),
    Document.find()
      .populate('category', 'name')
      .populate('uploadedBy', 'name email')
      .sort({ uploadedAt: -1, _id: -1 })
      .limit(5),
    Category.aggregate([
      {
        $lookup: {
          from: 'documents',
          localField: '_id',
          foreignField: 'category',
          as: 'docs',
        },
      },
      {
        $project: {
          _id: 1,
          name: 1,
          count: { $size: '$docs' },
          totalSize: { $sum: '$docs.fileSize' },
        },
      },
      { $sort: { count: -1, name: 1 } },
    ]),
  ]);

  const totalStorageUsed = storageAggregation.length > 0 ? storageAggregation[0].totalSize : 0;

  return {
    totalDocuments,
    documentsThisMonth,
    totalCategories,
    totalStorageUsed,
    recentlyUploadedDocuments: recentDocs.map(toDocumentDTO),
    categoryDistribution,
  };
};

module.exports = {
  getDashboardStats,
};
