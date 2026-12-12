
const jwt = require("jsonwebtoken");

async function loginAdmin(req, res) {
    const { email, password } = req.body || {};

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        !email.trim() ||
        !password
    ) {
        return res.status(400).json({
            message: "Admin email and password are required.",
        });
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminSecret = process.env.ADMIN_JWT_SECRET;

    if (!adminEmail || !adminPassword || !adminSecret) {
        return res.status(500).json({
            message: "Admin authentication is not configured.",
        });
    }

    try {
        const emailMatches =
            email.trim().toLowerCase() === adminEmail.trim().toLowerCase();

        const passwordMatches = password === adminPassword;

        if (!emailMatches || !passwordMatches) {
            return res.status(401).json({
                message: "Invalid admin email or password.",
            });
        }

        const token = jwt.sign(
            {
                type: "admin",
                email: adminEmail.trim().toLowerCase(),
            },
            adminSecret,
            {
                expiresIn: process.env.ADMIN_JWT_EXPIRES_IN || "8h",
                issuer: "ipl-admin",
            }
        );

        return res.status(200).json({
            message: "Admin login successful.",
            token,
            admin: {
                email: adminEmail.trim().toLowerCase(),
                role: "admin",
            },
        });
    } catch (error) {
        console.error("Admin login error:", error);

        return res.status(500).json({
            message: "Admin login failed.",
        });
    }
}

module.exports = { loginAdmin };
