// PharmaCare — Customer себеті

const CART_KEY = 'pharmacare_cart';

// Себеттегі дәрілерді алу
function getCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
        return [];
    }
}

// Себетті сақтау
function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

// Дәріні себетке қосу
function addToCart(medicine) {
    const cart = getCart();

    const existing = cart.find(
        item => item._id === medicine._id
    );

    if (existing) {
        if (existing.quantity >= medicine.quantity) {
            alert('Қоймада жеткілікті дәрі жоқ!');
            return;
        }

        existing.quantity++;
    } else {
        if (medicine.quantity <= 0) {
            alert('Дәрі қоймада жоқ!');
            return;
        }

        cart.push({
            _id: medicine._id,
            name: medicine.name,
            price: medicine.price,
            quantity: 1,
            stock: medicine.quantity
        });
    }

    saveCart(cart);
    alert('✅ Дәрі себетке қосылды!');
}

// Себеттегі дәрі санын өзгерту
function changeQuantity(id, amount) {
    const cart = getCart();
    const item = cart.find(m => m._id === id);

    if (!item) return;

    const nextQuantity = item.quantity + amount;

    if (nextQuantity > item.stock) {
        alert('Қоймадағы дәрі саны жеткіліксіз!');
        return;
    }

    item.quantity = nextQuantity;

    saveCart(cart.filter(m => m.quantity > 0));
    renderCart();
}

// Себеттен дәріні өшіру
function removeFromCart(id) {
    saveCart(getCart().filter(m => m._id !== id));
    renderCart();
}

// Себетті көрсету
function renderCart() {
    const tbody = document.getElementById('cartItems');
    if (!tbody) return;

    const cart = getCart();
    tbody.innerHTML = '';

    let total = 0;

    cart.forEach(item => {
        const sum = item.price * item.quantity;
        total += sum;

        const tr = document.createElement('tr');

        // Дәрі атауы мен бағасын қауіпсіз көрсету
        const nameTd = document.createElement('td');
        nameTd.textContent = item.name;

        const priceTd = document.createElement('td');
        priceTd.textContent = item.price + ' ₸';

        const quantityTd = document.createElement('td');

        const minus = document.createElement('button');
        minus.textContent = '−';
        minus.onclick = () => changeQuantity(item._id, -1);

        const count = document.createElement('span');
        count.textContent = ' ' + item.quantity + ' ';

        const plus = document.createElement('button');
        plus.textContent = '+';
        plus.onclick = () => changeQuantity(item._id, 1);

        quantityTd.append(minus, count, plus);

        const sumTd = document.createElement('td');
        sumTd.textContent = sum + ' ₸';

        const actionTd = document.createElement('td');

        const remove = document.createElement('button');
        remove.textContent = 'Өшіру';
        remove.className = 'btn btn-danger btn-small';
        remove.onclick = () => removeFromCart(item._id);

        actionTd.appendChild(remove);

        tr.append(
            nameTd,
            priceTd,
            quantityTd,
            sumTd,
            actionTd
        );

        tbody.appendChild(tr);
    });

    if (cart.length === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');

        td.colSpan = 5;
        td.textContent = 'Себет бос';

        tr.appendChild(td);
        tbody.appendChild(tr);
    }

    document.getElementById('cartTotal').textContent =
        total.toLocaleString('kk-KZ') + ' ₸';
}

document.addEventListener('DOMContentLoaded', renderCart);
// ==========================================
// ТАПСЫРЫС БЕРУ
// ==========================================

async function checkout() {
    const cart = getCart();
    const button = document.getElementById('checkoutBtn');
    const message = document.getElementById('cartMessage');

    if (cart.length === 0) {
        alert('Себет бос! Алдымен дәрі таңдаңыз.');
        return;
    }

    const token = sessionStorage.getItem('token');

    if (!token) {
        alert('Тапсырыс беру үшін жүйеге кіріңіз!');
        window.location.href = '/login.html';
        return;
    }

    button.disabled = true;
    button.textContent = 'Тапсырыс жіберілуде...';
    message.textContent = '';

    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                items: cart.map(item => ({
                    medicineId: item._id,
                    quantity: item.quantity
                }))
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || 'Тапсырыс беру кезінде қате шықты'
            );
        }

        // Тапсырыс сәтті сақталса, себетті тазалаймыз
        saveCart([]);

        alert('✅ Тапсырысыңыз сәтті қабылданды!');

        window.location.href = '/orders.html';

    } catch (error) {
        message.textContent = '❌ ' + error.message;
        message.style.color = 'red';
    } finally {
        button.disabled = false;
        button.textContent = '✓ Тапсырыс беру';
    }
}

// ==========================================
// МЕНІҢ ТАПСЫРЫСТАРЫМ
// ==========================================

async function loadMyOrders() {
    const tbody = document.getElementById('ordersTable');

    if (!tbody) return;

    const token = sessionStorage.getItem('token');

    if (!token) {
        tbody.innerHTML =
            '<tr><td colspan="5">Алдымен жүйеге кіріңіз</td></tr>';
        return;
    }

    try {
        const response = await fetch('/api/orders/my', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const orders = await response.json();

        if (!response.ok) {
            throw new Error(
                orders.message || 'Тапсырыстар жүктелмеді'
            );
        }

        tbody.innerHTML = '';

        if (orders.length === 0) {
            tbody.innerHTML =
                '<tr><td colspan="5">Әзірге тапсырыс жоқ</td></tr>';
            return;
        }

        orders.forEach((order, index) => {
            const tr = document.createElement('tr');

            const numberTd = document.createElement('td');
            numberTd.textContent = index + 1;

            const dateTd = document.createElement('td');
            dateTd.textContent = new Date(
                order.createdAt
            ).toLocaleString('kk-KZ');

            const medicinesTd = document.createElement('td');
            medicinesTd.textContent = order.items
                .map(item => `${item.name} × ${item.quantity}`)
                .join(', ');

            const totalTd = document.createElement('td');
            totalTd.textContent =
                order.total.toLocaleString('kk-KZ') + ' ₸';

            const statusTd = document.createElement('td');

            const statuses = {
                pending: '⏳ Күтілуде',
                confirmed: '✅ Расталды',
                completed: '📦 Орындалды',
                cancelled: '❌ Бас тартылды'
            };

            statusTd.textContent =
                statuses[order.status] || order.status;

            tr.append(
                numberTd,
                dateTd,
                medicinesTd,
                totalTd,
                statusTd
            );

            tbody.appendChild(tr);
        });

    } catch (error) {
        tbody.innerHTML = '';

        const tr = document.createElement('tr');
        const td = document.createElement('td');

        td.colSpan = 5;
        td.textContent = '❌ ' + error.message;

        tr.appendChild(td);
        tbody.appendChild(tr);
    }
}

// ==========================================
// БЕТ АШЫЛҒАНДА ФУНКЦИЯЛАРДЫ ҚОСУ
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    const checkoutBtn = document.getElementById('checkoutBtn');

    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', checkout);
    }

    loadMyOrders();
});