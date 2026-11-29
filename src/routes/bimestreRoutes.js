import express from 'express';
import { listarBimestres } from '../controllers/bimestreController.js';

const router = express.Router();

// Os bimestres são apenas consultados pela interface.
router.get('/', listarBimestres);

export default router;
