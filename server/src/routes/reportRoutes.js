const express = require('express')
const authMiddleware = require('../middleware/authMiddleware')
const { getReports } = require('../controllers/reportController')

const router = express.Router()

router.use(authMiddleware)
router.get('/', getReports)

module.exports = router
