import fs from "node:fs/promises";
import userRepository from "../repositories/user.repository.js";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  AppError,
} from "../errors/AppError.js";
import { ERROR_CODES } from "../errors/errorDictionary.js";
import { USER_ROLES, USER_STATUS } from "../utils/constants.js";
import logger from "../config/logger.js";

const ALLOWED_USER_DOC_TYPES = new Set(["DNI", "PASSPORT", "LICENSE", "PROOF_OF_ADDRESS"]);

class UserService {
  async listUsers({ page = 1, limit = 10, role, status } = {}) {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      throw new ValidationError("El parámetro 'page' debe ser un entero mayor o igual a 1", {
        field: "page",
      });
    }

    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
      throw new ValidationError("El parámetro 'limit' debe ser un entero entre 1 y 50", {
        field: "limit",
      });
    }

    if (role && !Object.values(USER_ROLES).includes(role)) {
      throw new ValidationError(
        `Rol inválido. Valores permitidos: ${Object.values(USER_ROLES).join(", ")}`,
        { field: "role" },
        ERROR_CODES.INVALID_ROLE
      );
    }

    if (status && !Object.values(USER_STATUS).includes(status)) {
      throw new ValidationError(
        `Estado inválido. Valores permitidos: ${Object.values(USER_STATUS).join(", ")}`,
        { field: "status" }
      );
    }

    return userRepository.findAll({
      page: parsedPage,
      limit: parsedLimit,
      role: role || null,
      status: status || null,
    });
  }

  async getUserById(id) {
    const user = await userRepository.findById(id);
    if (!user) {
      logger.warning(`Usuario no encontrado con id=${id}`);
      throw new NotFoundError(ERROR_CODES.USER_NOT_FOUND, "Usuario no encontrado");
    }
    return user;
  }

  async createUser(payload) {
    const { name, email, role } = payload;

    if (!name || !email) {
      logger.warning("Intento de crear usuario sin name o email");
      throw new ValidationError("name y email son obligatorios");
    }

    const resolvedRole = role || USER_ROLES.USER;
    if (!Object.values(USER_ROLES).includes(resolvedRole)) {
      logger.warning(`Rol inválido al crear usuario: role=${resolvedRole}`);
      throw new ValidationError(
        `Rol inválido. Valores permitidos: ${Object.values(USER_ROLES).join(", ")}`,
        null,
        ERROR_CODES.INVALID_ROLE
      );
    }

    const existing = await userRepository.findByEmail(email);
    if (existing) {
      logger.warning(`Conflicto al crear usuario: email duplicado ${email}`);
      throw new ConflictError("El email ya está registrado");
    }

    const created = await userRepository.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      role: resolvedRole,
      status: USER_STATUS.ACTIVE,
    });
    logger.info(`Usuario creado: id=${created._id}, role=${created.role}`);
    return created;
  }

  async updateRole(id, role) {
    if (!Object.values(USER_ROLES).includes(role)) {
      logger.warning(`Rol inválido al actualizar usuario id=${id}: role=${role}`);
      throw new ValidationError(
        `Rol inválido. Valores permitidos: ${Object.values(USER_ROLES).join(", ")}`,
        null,
        ERROR_CODES.INVALID_ROLE
      );
    }

    await this.getUserById(id);
    const updated = await userRepository.updateById(id, { role });
    logger.info(`Rol actualizado para usuario id=${id} -> ${role}`);
    return updated;
  }

  async uploadDocument(userId, file, rawDocType) {
    const documentType = String(rawDocType || "").trim().toUpperCase();

    if (!documentType || !ALLOWED_USER_DOC_TYPES.has(documentType)) {
      if (file?.path) await fs.unlink(file.path).catch(() => {});
      logger.warning(
        `Tipo de documento inválido para usuario id=${userId}: documentType=${rawDocType}`
      );
      throw new ValidationError(
        `Tipo de documento inválido. Valores permitidos: ${Array.from(ALLOWED_USER_DOC_TYPES).join(", ")}`,
        { field: "documentType" }
      );
    }

    if (!file) {
      logger.warning(`Intento de subir documento sin archivo para usuario id=${userId}`);
      throw new ValidationError("Debe adjuntar un archivo en el campo 'file'", {
        field: "file",
      });
    }

    await this.getUserById(userId);

    const metadata = {
      originalName: file.originalname,
      fileName: file.filename,
      path: file.path,
      mimeType: file.mimetype,
      size: file.size,
      documentType,
      uploadedAt: new Date(),
    };

    try {
      const updatedUser = await userRepository.addDocument(userId, metadata);
      logger.info(
        `Documento ${documentType} subido para usuario id=${userId} (${file.filename})`
      );
      return { user: updatedUser, document: metadata };
    } catch (error) {
      if (file?.path) await fs.unlink(file.path).catch(() => {});
      logger.error(`Error al guardar metadatos de documento para usuario id=${userId}: ${error.message}`);
      throw new AppError(
        ERROR_CODES.INTERNAL_ERROR,
        "Error al guardar los metadatos del documento",
        { reason: error.message }
      );
    }
  }
}

export default new UserService();