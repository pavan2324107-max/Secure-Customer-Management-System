const express = require('express');
const followUpController = require('../controllers/followUpController');
const requireAuth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateFollowUpSchema } = require('../validators/crmValidator');

const router = express.Router();

router.use(requireAuth);

router.get('/', followUpController.list);
router.patch('/:id', validate(updateFollowUpSchema), followUpController.update);

module.exports = router;
