const API = '/api/sequelize';

let medicines = [];

const token = sessionStorage.getItem('token');

const $ = id => document.getElementById(id);

async function request(url, method = 'GET', data) {

    const response = await fetch(API + url, {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: data ? JSON.stringify(data) : undefined
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || 'Сұраныс қатесі');
    }

    return result;
}

function message(text, error = false) {
    $('message').textContent = text;
    $('message').style.color = error ? 'red' : 'green';
}

// Категорияларды шығару
async function loadCategories() {

    const categories = await request('/categories');

    $('categoryId').replaceChildren(
        new Option('Категория таңдаңыз', '')
    );

    categories.forEach(c => {
        $('categoryId').add(new Option(c.name, c.id));
    });

    $('categoryCount').textContent = categories.length;
}

// Дәрілерді шығару
async function loadMedicines() {

    try {

        medicines = await request('/medicines');

        $('connection').textContent = '🟢 MySQL қосылды';

        $('medicineCount').textContent = medicines.length;

        $('stockCount').textContent = medicines.reduce(
            (sum, m) => sum + Number(m.quantity), 0
        );

        renderMedicines();

    } catch (error) {

        $('connection').textContent = '🔴 Деректер жүктелмеді';
        message(error.message, true);
    }
}

// Кестені көрсету
function renderMedicines() {

    const search = $('search').value.toLowerCase();

    const filtered = medicines.filter(m =>
        m.name.toLowerCase().includes(search)
    );

    const table = $('medicineTable');

    table.replaceChildren();

    filtered.forEach(m => {

        const row = table.insertRow();

        const values = [
            m.id,
            m.name,
            `${m.price} ₸`,
            m.quantity,
            m.Category?.name || '—',
            m.MedicineInfo?.manufacturer || '—',
            m.Suppliers?.map(s => s.name).join(', ') || '—'
        ];

        values.forEach(value => {
            row.insertCell().textContent = value;
        });

        const actions = row.insertCell();

        const edit = document.createElement('button');
        edit.className = 'edit-btn';
        edit.textContent = '✏️ Өзгерту';
        edit.onclick = () => editMedicine(m.id);

        const del = document.createElement('button');
        del.className = 'delete-btn';
        del.textContent = '🗑 Өшіру';
        del.onclick = () => deleteMedicine(m.id);

        actions.append(edit, del);
    });
}

// Дәрі қосу және өзгерту
$('medicineForm').addEventListener('submit', async e => {

    e.preventDefault();

    const id = $('medicineId').value;

    const data = {
        name: $('name').value,
        price: Number($('price').value),
        quantity: Number($('quantity').value),
        categoryId: $('categoryId').value || null
    };

    try {

        const result = await request(
            id ? `/medicines/${id}` : '/medicines',
            id ? 'PUT' : 'POST',
            data
        );

        resetForm();
        message(result.message);

        await loadMedicines();

    } catch (error) {
        message(error.message, true);
    }
});

// Өзгерту формасы
function editMedicine(id) {

    const m = medicines.find(item => item.id === id);

    if (!m) return;

    $('medicineId').value = m.id;
    $('name').value = m.name;
    $('price').value = m.price;
    $('quantity').value = m.quantity;
    $('categoryId').value = m.categoryId || '';

    $('formTitle').textContent = '✏️ Дәріні өзгерту';

    $('medicineForm').scrollIntoView({
        behavior: 'smooth'
    });
}

// Дәріні өшіру
async function deleteMedicine(id) {

    if (!confirm('Дәріні өшіргіңіз келе ме?')) return;

    try {

        const result = await request(
            `/medicines/${id}`,
            'DELETE'
        );

        message(result.message);

        await loadMedicines();

    } catch (error) {
        message(error.message, true);
    }
}

// Форманы тазалау
function resetForm() {

    $('medicineForm').reset();
    $('medicineId').value = '';
    $('formTitle').textContent = '➕ Жаңа дәрі қосу';
}

$('resetBtn').addEventListener('click', resetForm);

$('search').addEventListener('input', renderMedicines);

// Бетті іске қосу
async function init() {

    if (!token) {
        location.href = '/login.html';
        return;
    }

    try {
        await loadCategories();
        await loadMedicines();
    } catch (error) {
        $('connection').textContent = '🔴 Деректер жүктелмеді';
        message(error.message, true);
    }
}

init();