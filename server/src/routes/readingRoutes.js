const express = require('express')
const authMiddleware = require('../middleware/authMiddleware')
const {
  getReadings,
  createReading,
  updateReading,
  deleteReading,
} = require('../controllers/readingController')

const router = express.Router()

router.param('id', (req, res, next, id) => {
  const numericId = Number(id)
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(numericId) || numericId > 2147483647) {
    return res.status(400).json({ message: 'Please provide a valid reading ID.' })
  }
  req.params.id = numericId
  return next()
})

router.use(authMiddleware)
router.get('/', getReadings)
router.post('/', createReading)
router.put('/:id', updateReading)
router.delete('/:id', deleteReading)

module.exports = router
