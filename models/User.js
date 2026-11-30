const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Пайдаланушының деректер құрылымы
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Атыңызды енгізіңіз'],
        trim: true
    },

    email: {
        type: String,
        required: [true, 'Email енгізіңіз'],
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: [true, 'Құпиясөз енгізіңіз'],
        minlength: 6,
        select: false
    },

    role: {
        type: String,
        enum: ['admin', 'customer'],
        default: 'customer'
    }
}, {
    timestamps: true
});

// Құпиясөзді MongoDB-ге сақтамас бұрын хэштеу
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;

    this.password = await bcrypt.hash(this.password, 12);
});

// Құпиясөзді тексеру
userSchema.methods.comparePassword = async function (password) {
    return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model('User', userSchema);