import { User } from "../models/User.js";
import { USER_STATUS } from "../utils/constants.js";

const SAFE_USER_PROJECTION = "name email role status documents createdAt updatedAt";

class UserRepository {
  async findAll({
    includeInactive = false,
    role = null,
    status = null,
    page = 1,
    limit = 10,
  } = {}) {
    const filter = {};

    if (status) {
      filter.status = status;
    } else if (!includeInactive) {
      filter.status = { $ne: USER_STATUS.INACTIVE };
    }

    if (role) {
      filter.role = role;
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      User.find(filter)
        .select(SAFE_USER_PROJECTION)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findById(id) {
    return User.findById(id).select(SAFE_USER_PROJECTION).lean();
  }

  async findByEmail(email) {
    return User.findOne({ email: email.toLowerCase().trim() })
      .select(SAFE_USER_PROJECTION)
      .lean();
  }

  async create(data) {
    const created = await User.create(data);
    return this.findById(created._id);
  }

  async updateById(id, updateData) {
    return User.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true, projection: SAFE_USER_PROJECTION }
    ).lean();
  }

  async addDocument(userId, documentMetadata) {
    return User.findByIdAndUpdate(
      userId,
      { $push: { documents: documentMetadata } },
      { new: true, runValidators: true, projection: SAFE_USER_PROJECTION }
    ).lean();
  }

  async insertMany(usersData) {
    return User.insertMany(usersData, { ordered: true });
  }
}

export default new UserRepository();