import userService from "../services/user.service.js";
import { HTTP_STATUS } from "../utils/constants.js";

class UserController {
  async getAll(req, res, next) {
    try {
      const { page = 1, limit = 10, role, status } = req.query;
      const result = await userService.listUsers({ page, limit, role, status });
      res.status(HTTP_STATUS.OK).json({
        data: result.items,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const user = await userService.getUserById(req.params.id);
      res.status(HTTP_STATUS.OK).json({ data: user });
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const user = await userService.createUser(req.body);
      res.status(HTTP_STATUS.CREATED).json({ data: user });
    } catch (error) {
      next(error);
    }
  }

  async updateRole(req, res, next) {
    try {
      const user = await userService.updateRole(req.params.id, req.body.role);
      res.status(HTTP_STATUS.OK).json({ data: user });
    } catch (error) {
      next(error);
    }
  }

  async uploadDocument(req, res, next) {
    try {
      const result = await userService.uploadDocument(
        req.params.id,
        req.file,
        req.body?.documentType
      );
      res.status(HTTP_STATUS.CREATED).json({ data: result });
    } catch (error) {
      next(error);
    }
  }
}

export default new UserController();