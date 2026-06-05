import { Router, type IRouter } from "express";
import healthRouter from "./health";
import chatsRouter from "./chats";
import messagesRouter from "./messages";
import messagesDirectRouter from "./messages-direct";
import streamRouter from "./stream";
import agentsRouter from "./agents";
import memoriesRouter from "./memories";
import filesRouter from "./files";
import settingsRouter from "./settings";
import analyticsRouter from "./analytics";
import imagesRouter from "./images";
import foldersRouter from "./folders";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/chats", chatsRouter);
router.use("/chats/:chatId/messages", messagesRouter);
router.use("/messages", messagesDirectRouter);
router.use("/stream", streamRouter);
router.use("/agents", agentsRouter);
router.use("/memories", memoriesRouter);
router.use("/files", filesRouter);
router.use("/settings", settingsRouter);
router.use("/analytics", analyticsRouter);
router.use("/images", imagesRouter);
router.use("/folders", foldersRouter);

export default router;
