const token = sessionStorage.getItem('token');
const ordersBody =
    document.getElementById('adminOrdersBody') ||
    document.getElementById('ordersBody');

const message =
    document.getElementById('adminOrdersMessage') ||
    document.getElementById('message');

const statusNames = {
    pending: '🟡 Күтуде',
    confirmed: '🟢 Расталды',
    completed: '🔵 Аяқталды',
    cancelled: '🔴 Бас тартылды'
};

function showMessage(text, color = '#167d52') {
    message.textContent = text;
    message.style.color = color;
}

function makeCell(row, value) {
    const cell = document.createElement('td');
    cell.textContent = value;
    row.appendChild(cell);
    return cell;
}

async function loadOrders() {
    if (!token) {
        showMessage('Алдымен админ аккаунтымен жүйеге кіріңіз.', 'red');
        return;
    }

    try {
        const response = await fetch('/api/admin/orders', {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message ||
                data.error?.message ||
                'Тапсырыстарды алу мүмкін болмады'
            );
        }

        ordersBody.replaceChildren();

        if (data.length === 0) {
            showMessage('Әзірге тапсырыстар жоқ.');
            return;
        }

        showMessage(`Барлығы ${data.length} тапсырыс табылды.`);

        for (const order of data) {
            const row = document.createElement('tr');

            makeCell(
                row,
                `${order.customer?.name || 'Белгісіз'}\n${order.customer?.email || ''}`
            ).style.whiteSpace = 'pre-line';

            makeCell(
                row,
                order.items
                    .map(item => `${item.name} × ${item.quantity}`)
                    .join('\n')
            ).style.whiteSpace = 'pre-line';

            makeCell(
                row,
                `${Number(order.total).toLocaleString('kk-KZ')} ₸`
            );

            const statusCell = document.createElement('td');
            const badge = document.createElement('span');

            badge.className = `status ${order.status}`;
            badge.textContent = statusNames[order.status] || order.status;

            statusCell.appendChild(badge);
            row.appendChild(statusCell);

            const actionsCell = document.createElement('td');

            if (order.status === 'pending') {
                const confirmBtn = document.createElement('button');
                confirmBtn.className = 'action-btn confirm-btn';
                confirmBtn.textContent = '✓ Қабылдау';

                const cancelBtn = document.createElement('button');
                cancelBtn.className = 'action-btn cancel-btn';
                cancelBtn.textContent = '✕ Бас тарту';

                confirmBtn.onclick = () =>
                    updateOrder(order._id, 'confirm', confirmBtn, cancelBtn);

                cancelBtn.onclick = () => {
                    if (confirm('Осы тапсырыстан бас тартасыз ба?')) {
                        updateOrder(order._id, 'cancel', confirmBtn, cancelBtn);
                    }
                };

                actionsCell.append(confirmBtn, cancelBtn);
            } else {
                actionsCell.textContent = 'Өңделген';
            }

            row.appendChild(actionsCell);
            ordersBody.appendChild(row);
        }

    } catch (error) {
        showMessage(error.message, 'red');
    }
}

async function updateOrder(id, action, confirmBtn, cancelBtn) {
    confirmBtn.disabled = true;
    cancelBtn.disabled = true;

    try {
        const response = await fetch(
            `/api/admin/orders/${id}/${action}`,
            {
                method: 'PUT',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message ||
                data.error?.message ||
                'Тапсырысты өзгерту мүмкін болмады'
            );
        }

        await loadOrders();

    } catch (error) {
        showMessage(error.message, 'red');
        confirmBtn.disabled = false;
        cancelBtn.disabled = false;
    }
}

loadOrders();