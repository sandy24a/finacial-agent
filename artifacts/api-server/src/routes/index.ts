import { Router, type IRouter } from "express";
import healthRouter from "./health";
import financialAiRouter from "./financial-ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/financial-ai", financialAiRouter);

export default router;
