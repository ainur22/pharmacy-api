document.addEventListener('DOMContentLoaded', async () => {

    const token = sessionStorage.getItem('token');
    const user = JSON.parse(sessionStorage.getItem('user') || '{}');

    if (!token || user.role !== 'admin') return;

    const main = document.querySelector('main');

    if (!main) return;

    const section = document.createElement('section');

    section.className = 'panel';
    section.style.marginTop = '25px';

    section.innerHTML = `
        <h2>💱 Валюта бағамдары</h2>
        <p>Сыртқы API арқылы алынған мәліметтер</p>
        <br>
        <div class="stats-grid">
            <div class="stat-card">
                <div>🇺🇸 USD</div>
                <h2 id="usdRate">...</h2>
            </div>
            <div class="stat-card">
                <div>🇪🇺 EUR</div>
                <h2 id="eurRate">...</h2>
            </div>
            <div class="stat-card">
                <div>🇷🇺 RUB</div>
                <h2 id="rubRate">...</h2>
            </div>
        </div>
        <p id="rateStatus">Жүктелуде...</p>
    `;

    main.appendChild(section);

    try {
        const response = await fetch('/api/exchange-rates', {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'API қатесі');
        }

        document.getElementById('usdRate').textContent =
            data.USD.toFixed(2) + ' ₸';

        document.getElementById('eurRate').textContent =
            data.EUR.toFixed(2) + ' ₸';

        document.getElementById('rubRate').textContent =
            data.RUB.toFixed(2) + ' ₸';

        document.getElementById('rateStatus').textContent =
            '🟢 Сыртқы API қосылды. Жаңартылған: ' + data.updated;

    } catch (error) {
        document.getElementById('rateStatus').textContent =
            '🔴 ' + error.message;
    }
});
