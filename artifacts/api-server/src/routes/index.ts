import { Router, type IRouter } from "express";
import healthRouter from "./health";
import accountsRouter from "./accounts";
import campaignsRouter from "./campaigns";
import adGroupsRouter from "./adGroups";
import keywordsRouter from "./keywords";
import reportsRouter from "./reports";
import dashboardRouter from "./dashboard";
import budgetsRouter from "./budgets";

const router: IRouter = Router();

router.use(healthRouter);
router.use(accountsRouter);
router.use(campaignsRouter);
router.use(adGroupsRouter);
router.use(keywordsRouter);
router.use(reportsRouter);
router.use(dashboardRouter);
router.use(budgetsRouter);

export default router;
