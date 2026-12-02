import { Delivery } from "../models/Delivery.js";

class DeliveryRepository {
  async findAll({ page = 1, limit = 20, status = null } = {}) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
    const filter = status ? { status } : {};

    return Delivery.find(filter)
      .populate("order", "code status priority totalAmount")
      .populate("courier", "name email role")
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean();
  }

  async insertMany(deliveriesData) {
    return Delivery.insertMany(deliveriesData, { ordered: true });
  }
}

export default new DeliveryRepository();