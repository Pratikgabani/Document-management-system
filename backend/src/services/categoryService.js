const mongoose = require('mongoose');
const Category = require('../models/Category');
const Document = require('../models/Document');
const ApiError = require('../utils/ApiError');
const { escapeRegex, sanitizeText } = require('../utils/fileValidation');

/**
 * Returns all categories sorted alphabetically with live document counts.
 */
const getAllCategories = async () => {
  const categories = await Category.aggregate([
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
        description: 1,
        createdAt: 1,
        updatedAt: 1,
        documentCount: { $size: '$docs' },
      },
    },
    { $sort: { name: 1 } },
  ]);

  return categories;
};

/**
 * Creates a new category after checking case-insensitive name uniqueness.
 */
const createCategory = async ({ name, description }) => {
  const cleanName = sanitizeText(name);
  const cleanDescription = sanitizeText(description);

  if (!cleanName) {
    throw new ApiError(400, 'Category name is required');
  }

  const existing = await Category.findOne({
    name: { $regex: new RegExp(`^${escapeRegex(cleanName)}$`, 'i') },
  });

  if (existing) {
    throw new ApiError(409, `Category "${existing.name}" already exists`);
  }

  const category = await Category.create({
    name: cleanName,
    description: cleanDescription,
  });

  return {
    ...category.toObject(),
    documentCount: 0,
  };
};

/**
 * Updates an existing category's name and description.
 */
const updateCategory = async (id, { name, description }) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid category ID');
  }

  const category = await Category.findById(id);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const cleanName = sanitizeText(name);
  const cleanDescription = description !== undefined ? sanitizeText(description) : category.description;

  if (!cleanName) {
    throw new ApiError(400, 'Category name is required');
  }

  const duplicate = await Category.findOne({
    _id: { $ne: id },
    name: { $regex: new RegExp(`^${escapeRegex(cleanName)}$`, 'i') },
  });

  if (duplicate) {
    throw new ApiError(409, `Category "${duplicate.name}" already exists`);
  }

  category.name = cleanName;
  category.description = cleanDescription;
  await category.save();

  const documentCount = await Document.countDocuments({ category: category._id });

  return {
    ...category.toObject(),
    documentCount,
  };
};

/**
 * Deletes a category only if no documents are currently assigned to it.
 */
const deleteCategory = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid category ID');
  }

  const category = await Category.findById(id);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const assignedCount = await Document.countDocuments({ category: id });
  if (assignedCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete category "${category.name}" because ${assignedCount} document(s) are assigned to it`
    );
  }

  await Category.deleteOne({ _id: id });
  return { deletedId: id, name: category.name };
};

module.exports = {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
