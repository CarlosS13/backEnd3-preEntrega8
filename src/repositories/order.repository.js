import { Order } from "../models/Order.js";

class OrderRepository {
  async findAll({ page = 1, limit = 20, status = null } = {}) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
    const filter = status ? { status } : {};

    return Order.find(filter)
      .populate("customer", "name email role")
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean();
  }

  async findById(id) {
    return Order.findById(id).lean();
  }

  async attachReceipt(orderId, receiptMetadata) {
    return Order.findByIdAndUpdate(
      orderId,
      { $set: { receipt: receiptMetadata } },
      { new: true, runValidators: true }
    ).lean();
  }

  async insertMany(ordersData) {
    return Order.insertMany(ordersData, { ordered: true });
  }
}

export default new OrderRepository();