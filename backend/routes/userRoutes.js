const express = require("express");
const { registerOfficer, getAllDepartments, loginUser } = require("../controllers/userController");

const router = express.Router();

router.post("/register-officer", registerOfficer);
router.get("/departments", getAllDepartments);
router.post("/login", loginUser);

module.exports = router;
