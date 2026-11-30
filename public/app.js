

const page = document.body.dataset.page;

// API сұранысы — JWT арқылы
async function api(url, options = {}) {
    const token = sessionStorage.getItem('token');

    const response = await fetch(url, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {}),
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
    });
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Сервер қатесі');
    }

    return data;
}

// Ақша форматы
function money(value) {
    return Number(value || 0).toLocaleString('kk-KZ') + ' ₸';
}

// Элементке мәтін жазу
function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

// Қоймадағы мәртебе
function stockStatus(quantity) {
    if (quantity === 0) {
        return ['Таусылды', 'badge-red'];
    }

    if (quantity <= 10) {
        return ['Аз қалды', 'badge-yellow'];
    }

    return ['Қоймада бар', 'badge-green'];
}

// Кестеге ұяшық қосу
function addCell(row, text) {
    const td = document.createElement('td');
    td.textContent = text;
    row.appendChild(td);
    return td;
}

// Дәрілер кестесін толтыру
function renderMedicines(tableId, medicines, actions = false) {

    const user = JSON.parse(sessionStorage.getItem('user') || '{}');
    const isAdmin = user.role === 'admin';
    const isCustomer = user.role === 'customer';
    const showActions = actions && (isAdmin || isCustomer);

    const tbody = document.getElementById(tableId);

    if (!tbody) return;

    const table = tbody.closest('table');
    const actionHeader = table?.querySelector('thead th:last-child');

    if (actionHeader && actions) {
        actionHeader.style.display = showActions ? '' : 'none';
    }

    tbody.innerHTML = '';

    medicines.forEach((medicine, index) => {
        const tr = document.createElement('tr');

        addCell(tr, index + 1);
        addCell(tr, medicine.name);
        addCell(tr, medicine.category);
        addCell(tr, money(medicine.price));
        addCell(tr, medicine.quantity);
        addCell(tr, medicine.manufacturer || '—');

        const statusTd = document.createElement('td');
        const badge = document.createElement('span');
        const [status, color] = stockStatus(medicine.quantity);

        badge.className = 'badge ' + color;
        badge.textContent = status;

        statusTd.appendChild(badge);
        tr.appendChild(statusTd);


        // Customer үшін себетке қосу батырмасы
if (actions && isCustomer) {
    const td = document.createElement('td');

    const cartButton = document.createElement('button');
    cartButton.textContent = '🛒 Себетке қосу';
    cartButton.className = 'btn btn-small';

    cartButton.onclick = () => addToCart(medicine);

    if (medicine.quantity <= 0) {
        cartButton.disabled = true;
        cartButton.textContent = 'Қоймада жоқ';
    }

    td.appendChild(cartButton);
    tr.appendChild(td);
}
       if (actions && isAdmin) {
            const td = document.createElement('td');
         // Дәріні өзгерту батырмасы
const editButton = document.createElement('button');

editButton.textContent = '✏️ Өзгерту';
editButton.className = 'btn btn-small';

editButton.style.background = '#e0f2fe';
editButton.style.color = '#0369a1';
editButton.style.marginRight = '8px';

editButton.onclick = () => editMedicine(medicine);

// Дәріні өшіру батырмасы
const deleteButton = document.createElement('button');

deleteButton.textContent = 'Өшіру';
deleteButton.className = 'btn btn-danger btn-small';

deleteButton.onclick = () => deleteMedicine(medicine._id);

// Екі батырманы кестеге қосу
td.appendChild(editButton);
td.appendChild(deleteButton);

tr.appendChild(td);
        }

        tbody.appendChild(tr);
    });

    if (medicines.length === 0) {
        const tr = document.createElement('tr');
        const td = addCell(tr, 'Дәрілер табылмады');
       td.colSpan = showActions ? 8 : 7;
        td.className = 'empty';
        tbody.appendChild(tr);
    }
}

// Статистика
async function loadStats() {
    const stats = await api('/api/stats');

    setText('totalMedicines', stats.medicines);
    setText('totalStock', stats.stock);
    setText('totalSales', stats.sales);
    setText('totalRevenue', money(stats.revenue));
}

// Қойма
async function loadWarehouse() {
    const medicines = await api('/api/medicines');

    renderMedicines('warehouseTable', medicines);

    setText('totalMedicines', medicines.length);

    setText(
        'totalStock',
        medicines.reduce((sum, m) => sum + m.quantity, 0)
    );

    setText(
        'lowStock',
        medicines.filter(m => m.quantity <= 10).length
    );
}

// Дәрі қосу
function setupMedicineForm() {
    const form = document.getElementById('medicineForm');

    if (!form) return;

    form.addEventListener('submit', async event => {
        event.preventDefault();

        const medicine = {
            name: document.getElementById('name').value.trim(),
            price: Number(document.getElementById('price').value),
            category: document.getElementById('category').value.trim(),
            quantity: Number(document.getElementById('quantity').value),
            manufacturer: document.getElementById('manufacturer').value.trim()
        };

        const message = document.getElementById('formMessage');

        try {
            await api('/api/medicines', {
                method: 'POST',
                body: JSON.stringify(medicine)
            });

            message.textContent = '✅ Дәрі сәтті қосылды!';
            message.className = 'message success';

            form.reset();

            // Қоймадағы тізімді бірден жаңарту
            await loadWarehouse();

        } catch (error) {
            message.textContent = '❌ ' + error.message;
            message.className = 'message error';
        }
    });
}

// Дәрілер каталогы
let allMedicines = [];

async function loadMedicines() {
    allMedicines = await api('/api/medicines');

    renderMedicines('medicinesTable', allMedicines, true);
}

// Дәрі іздеу
function setupSearch() {
    const search = document.getElementById('searchMedicine');

    if (!search) return;

    search.addEventListener('input', () => {
        const query = search.value.toLowerCase();

        const filtered = allMedicines.filter(m =>
            m.name.toLowerCase().includes(query) ||
            m.category.toLowerCase().includes(query)
        );

        renderMedicines('medicinesTable', filtered, true);
    });
}

// =====================================
// Дәріні өзгерту — PUT сұранысы
// =====================================

// =====================================
// Дәріні өзгерту — Modal
// =====================================

function editMedicine(medicine) {
    document.getElementById('editId').value = medicine._id;
    document.getElementById('editName').value = medicine.name;
    document.getElementById('editCategory').value = medicine.category;
    document.getElementById('editPrice').value = medicine.price;
    document.getElementById('editQuantity').value = medicine.quantity;
    document.getElementById('editManufacturer').value = medicine.manufacturer;

    document.getElementById('editModal').classList.add('active');
}

function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
}

function setupEditModal() {
    const modal = document.getElementById('editModal');
    const form = document.getElementById('editMedicineForm');

    if (!modal || !form) return;

    document.getElementById('closeEditModal').onclick = closeEditModal;
    document.getElementById('cancelEdit').onclick = closeEditModal;

    // Терезенің сыртындағы бос жерді басқанда жабылады
    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            closeEditModal();
        }
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const id = document.getElementById('editId').value;

        const medicine = {
            name: document.getElementById('editName').value.trim(),
            category: document.getElementById('editCategory').value.trim(),
            price: Number(document.getElementById('editPrice').value),
            quantity: Number(document.getElementById('editQuantity').value),
            manufacturer: document.getElementById('editManufacturer').value.trim()
        };

        if (
            !medicine.name ||
            !medicine.category ||
            !medicine.manufacturer ||
            !Number.isFinite(medicine.price) ||
            !Number.isInteger(medicine.quantity) ||
            medicine.price < 0 ||
            medicine.quantity < 0
        ) {
            alert('❌ Мәліметтерді дұрыс толтырыңыз!');
            return;
        }

        try {
            await api('/api/medicines/' + id, {
                method: 'PUT',
                body: JSON.stringify(medicine)
            });

            closeEditModal();

            await loadMedicines();

            alert('✅ Дәрі мәліметтері сәтті өзгертілді!');

        } catch (error) {
            alert('❌ Қате: ' + error.message);
        }
    });
}

// Дәріні өшіру
async function deleteMedicine(id) {
    if (!confirm('Дәріні өшіргіңіз келе ме?')) return;

    try {
        await api('/api/medicines/' + id, {
            method: 'DELETE'
        });

        await loadMedicines();

    } catch (error) {
        alert(error.message);
    }
}

// Сатылымдар
async function loadSales() {
    const sales = await api('/api/sales');
    const tbody = document.getElementById('salesTable');

    if (!tbody) return;

    tbody.innerHTML = '';

    sales.forEach((sale, index) => {
        const tr = document.createElement('tr');

        addCell(tr, index + 1);
        addCell(tr, sale.medicineName);
        addCell(tr, sale.quantity);
        addCell(tr, money(sale.price));
        addCell(tr, money(sale.total));
        addCell(
            tr,
            new Date(sale.createdAt).toLocaleString('kk-KZ')
        );

        tbody.appendChild(tr);
    });
}

// Сатуға арналған дәрілер
async function loadSaleOptions() {
    const medicines = await api('/api/medicines');
    const select = document.getElementById('saleMedicine');

    if (!select) return;

    select.innerHTML = '<option value="">Дәріні таңдаңыз</option>';

    medicines.filter(m => m.quantity > 0).forEach(m => {
        const option = document.createElement('option');

        option.value = m._id;
        option.textContent =
            `${m.name} — ${money(m.price)} (${m.quantity} дана)`;

        select.appendChild(option);
    });
}

// Сату формасы
function setupSaleForm() {
    const form = document.getElementById('saleForm');

    if (!form) return;

    form.addEventListener('submit', async event => {
        event.preventDefault();

        const medicineId = document.getElementById('saleMedicine').value;
        const quantity = Number(
            document.getElementById('saleQuantity').value
        );

        try {
            await api('/api/sales', {
                method: 'POST',
                body: JSON.stringify({ medicineId, quantity })
            });

            const message = document.getElementById('saleMessage');
            message.textContent = '✅ Сатылым тіркелді!';
            message.className = 'message success';

            form.reset();

            await loadSales();
            await loadStats();
            await loadSaleOptions();

        } catch (error) {
            const message = document.getElementById('saleMessage');
            message.textContent = '❌ ' + error.message;
            message.className = 'message error';
        }
    });
}

// Беттерді іске қосу
async function start() {
    try {
        if (page === 'home') {
            await loadStats();
        }

        if (page === 'warehouse') {
            await loadWarehouse();
            setupMedicineForm();
        }

       if (page === 'medicines') {
    await loadMedicines();
    setupSearch();
    setupEditModal();
}

        if (page === 'sales') {
            await loadStats();
            await loadSales();
            await loadSaleOptions();
            setupSaleForm();
        }

    } catch (error) {
        console.error('Қате:', error);
        alert('Қате: ' + error.message);
    }
}

start();
// =====================================


// =====================================
// Admin / Customer мәзірін басқару
// =====================================

/// Admin және Customer мәзірін бөлу
document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('header nav');

    if (!nav) return;

    let user = {};

    try {
        user = JSON.parse(sessionStorage.getItem('user') || '{}');
    } catch (error) {
        user = {};
    }

    const token = sessionStorage.getItem('token');
    const role = token ? user.role : null;

    const links = [
        { href: '/', text: 'Басты бет' },
        { href: '/medicines', text: 'Дәрілер' }
    ];

    if (role === 'admin') {
        links.push(
            { href: '/warehouse', text: 'Қойма' },
            { href: '/sales', text: 'Сатылымдар' },
            { href: '/mysql.html', text: 'MySQL базасы' },
            { href: '/profile.html', text: '👤 Профиль' }
        );
    } else if (role === 'customer') {
        links.push(
            { href: '/cart.html', text: '🛒 Себет' },
            { href: '/orders.html', text: 'Менің тапсырыстарым' },
            { href: '/profile.html', text: '👤 Профиль' }
        );
    } else {
        links.push(
            { href: '/login.html', text: 'Кіру' },
            { href: '/register.html', text: 'Тіркелу' }
        );
    }

    // Ескі мәзірді өшіріп, жаңасын шығару
    nav.replaceChildren();

    const currentPath = window.location.pathname;

    links.forEach(link => {
        const a = document.createElement('a');

        a.href = link.href;
        a.textContent = link.text;

        if (link.href === currentPath) {
            a.classList.add('active');
        }

        nav.appendChild(a);
    });
});
