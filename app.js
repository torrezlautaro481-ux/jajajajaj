document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const screens = {
        login: document.getElementById('screen-login'),
        client: document.getElementById('screen-client'),
        accountant: document.getElementById('screen-accountant')
    };

    const forms = {
        login: document.getElementById('form-login'),
        budget: document.getElementById('form-budget')
    };

    const loginUsernameInput = document.getElementById('login-username');
    const loginPasswordInput = document.getElementById('login-password');
    const loginError = document.getElementById('login-error');

    // Client Elements
    const btnLogoutClient = document.getElementById('btn-logout-client');

    // Accountant Review Elements
    const reviewClientName = document.getElementById('review-client-name');
    const reviewVehicle = document.getElementById('review-vehicle');
    const reviewAmount = document.getElementById('review-amount');
    const reviewPaymentMethod = document.getElementById('review-payment-method');
    const reviewDetails = document.getElementById('review-details');
    const reviewStatus = document.getElementById('review-status');
    const reviewActionsContainer = document.getElementById('review-actions-container');
    const reviewFeedback = document.getElementById('review-feedback');
    const btnApprove = document.getElementById('btn-approve');
    const btnReject = document.getElementById('btn-reject');
    const btnLogoutAccountant = document.getElementById('btn-logout-accountant');

    // --- Helpers ---
    function showScreen(screenId) {
        Object.values(screens).forEach(screen => screen.classList.remove('active'));
        screens[screenId].classList.add('active');
    }

    function formatCurrency(amount) {
        return new Intl.NumberFormat('es-AR', {
            style: 'currency',
            currency: 'ARS',
            minimumFractionDigits: 0
        }).format(amount);
    }

    // Generate a unique storage key for a budget to persist its status
    function getBudgetKey(client, vehicle, amount, method) {
        return `budget_${client.trim()}_${vehicle.trim()}_${amount}_${method}`.toLowerCase().replace(/\s+/g, '_');
    }

    // Clear URL parameters
    function clearUrlParams() {
        const cleanUrl = window.location.origin + window.location.pathname;
        window.history.pushState({}, document.title, cleanUrl);
    }

    // --- Authentication Logic ---
    forms.login.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const username = loginUsernameInput.value.trim().toLowerCase();
        const password = loginPasswordInput.value;

        loginError.classList.add('hidden');

        // Simple mock credentials:
        // Client: Guillermo / 1234
        // Accountant: Contador / 1234
        if (username === 'guillermo' && password === '1234') {
            showScreen('client');
            forms.login.reset();
        } else if (username === 'contador' && password === '1234') {
            // Load accountant view empty or with default
            reviewClientName.textContent = "Guillermo";
            reviewVehicle.textContent = "Sin presupuesto cargado";
            reviewAmount.textContent = "$0";
            reviewPaymentMethod.textContent = "-";
            reviewDetails.textContent = "Inicia sesión a través del enlace de WhatsApp para evaluar un presupuesto real.";
            reviewActionsContainer.classList.add('hidden');
            reviewStatus.className = 'status-badge pending';
            reviewStatus.querySelector('span').textContent = 'Esperando Enlace';
            reviewFeedback.classList.add('hidden');
            
            showScreen('accountant');
            forms.login.reset();
        } else {
            loginError.classList.remove('hidden');
        }
    });

    // --- Client Flow (Guillermo) ---
    forms.budget.addEventListener('submit', (e) => {
        e.preventDefault();

        const vehicle = document.getElementById('budget-vehicle').value.trim();
        const amount = document.getElementById('budget-amount').value;
        const details = document.getElementById('budget-details').value.trim() || 'Sin detalles adicionales';
        const method = document.querySelector('input[name="payment-method"]:checked').value;
        const clientName = "Guillermo";

        // Create budget key to initialize status in localStorage as pending
        const budgetKey = getBudgetKey(clientName, vehicle, amount, method);
        if (!localStorage.getItem(budgetKey)) {
            localStorage.setItem(budgetKey, 'pending');
        }

        // Construct base application URL without parameters
        const baseUrl = window.location.origin + window.location.pathname;
        
        // Construct the URL with budget parameters that will open the accountant dashboard directly
        const accountantUrl = `${baseUrl}?role=contador&client=${encodeURIComponent(clientName)}&vehicle=${encodeURIComponent(vehicle)}&amount=${encodeURIComponent(amount)}&method=${encodeURIComponent(method)}&details=${encodeURIComponent(details)}`;

        // WhatsApp message requirements:
        // "Hola soy Guillermo, me gustaria que aprobaras el siguiente presuouesto."
        // (Maintaining the requested exact text "presuouesto" or slightly polished. Let's use "presupuesto" but keep it close to what they asked).
        const text = `Hola soy Guillermo, me gustaria que aprobaras el siguiente presupuesto.`;
        const fullMessage = `${text}\n\n👉 Abrir app para responder:\n${accountantUrl}`;

        // WhatsApp API format: +543854786570 -> 543854786570
        const whatsappNumber = "543854786570";
        const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(fullMessage)}`;

        // Redirect to WhatsApp
        window.open(whatsappUrl, '_blank');
    });

    btnLogoutClient.addEventListener('click', () => {
        showScreen('login');
    });

    // --- Accountant Flow (Aprobador) ---
    let currentBudgetKey = '';

    function checkIncomingBudget() {
        const params = new URLSearchParams(window.location.search);
        const role = params.get('role');

        if (role === 'contador') {
            const client = params.get('client') || 'Guillermo';
            const vehicle = params.get('vehicle') || '-';
            const amount = params.get('amount') || '0';
            const method = params.get('method') || '-';
            const details = params.get('details') || 'Sin detalles';

            // Populate accountant screen details
            reviewClientName.textContent = client;
            reviewVehicle.textContent = vehicle;
            reviewAmount.textContent = formatCurrency(amount);
            reviewPaymentMethod.textContent = method;
            reviewDetails.textContent = details;

            currentBudgetKey = getBudgetKey(client, vehicle, amount, method);
            
            // Check if this budget has already been processed (approved or rejected)
            const savedStatus = localStorage.getItem(currentBudgetKey) || 'pending';
            updateBudgetStatusUI(savedStatus);

            // Redirect and open directly into accountant view
            showScreen('accountant');
        }
    }

    function updateBudgetStatusUI(status) {
        reviewStatus.className = 'status-badge';
        reviewFeedback.className = 'feedback-box';

        if (status === 'pending') {
            reviewStatus.classList.add('pending');
            reviewStatus.querySelector('span').textContent = 'Pendiente';
            reviewActionsContainer.classList.remove('hidden');
            reviewFeedback.classList.add('hidden');
        } else if (status === 'approved') {
            reviewStatus.classList.add('approved');
            reviewStatus.querySelector('span').textContent = 'Aprobado';
            reviewActionsContainer.classList.add('hidden');
            reviewFeedback.classList.remove('hidden');
            reviewFeedback.classList.add('success');
            reviewFeedback.textContent = '✓ ¡Presupuesto Aprobado con Éxito!';
        } else if (status === 'rejected') {
            reviewStatus.classList.add('rejected');
            reviewStatus.querySelector('span').textContent = 'Rechazado';
            reviewActionsContainer.classList.add('hidden');
            reviewFeedback.classList.remove('hidden');
            reviewFeedback.classList.add('error');
            reviewFeedback.textContent = '✗ Presupuesto Rechazado';
        }
    }

    btnApprove.addEventListener('click', () => {
        if (currentBudgetKey) {
            localStorage.setItem(currentBudgetKey, 'approved');
            updateBudgetStatusUI('approved');
        }
    });

    btnReject.addEventListener('click', () => {
        if (currentBudgetKey) {
            localStorage.setItem(currentBudgetKey, 'rejected');
            updateBudgetStatusUI('rejected');
        }
    });

    btnLogoutAccountant.addEventListener('click', () => {
        clearUrlParams();
        showScreen('login');
    });

    // Run query string parameter check on load
    checkIncomingBudget();
});
