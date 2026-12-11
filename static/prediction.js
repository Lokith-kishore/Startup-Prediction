// Global variable to hold prediction chart
let probabilityChart = null;

// Convert USD to INR (sample conversion rate)
const USD_TO_INR = 50;

function populateCategories(categories) {
    const categorySelect = document.getElementById('category');
    categorySelect.innerHTML = '<option value="">-- Select Category --</option>';

    categories.forEach(cat => {
        const displayName = cat.split('_').map(word =>
            word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');

        const option = document.createElement('option');
        option.value = cat;
        option.textContent = displayName;
        categorySelect.appendChild(option);
    });
}

async function loadCategories() {
    try {
        const response = await fetch('/api/analysis');
        const data = await response.json();
        populateCategories(data.categories);
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

function updateProbabilityChart(successProbability) {
    const ctx = document.getElementById('probabilityChart');

    if (probabilityChart) {
        probabilityChart.destroy();
    }

    probabilityChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Success', 'Failure'],
            datasets: [{
                data: [successProbability, 100 - successProbability],
                backgroundColor: [
                    'rgba(46, 204, 113, 0.8)',
                    'rgba(231, 76, 60, 0.8)'
                ],
                borderColor: [
                    'rgba(46, 204, 113, 1)',
                    'rgba(231, 76, 60, 1)'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        font: { size: 14, weight: '600' },
                        padding: 15,
                        usePointStyle: true
                    }
                }
            }
        }
    });
}

function displayPredictionResult(result) {
    const resultContainer = document.getElementById('resultContainer');
    const resultMessage = document.getElementById('resultMessage');
    const resultRecommendation = document.getElementById('resultRecommendation');
    const statusBadge = document.getElementById('statusBadge');
    const successBar = document.getElementById('successBar');
    const failureBar = document.getElementById('failureBar');
    const successPercent = document.getElementById('successPercent');
    const failurePercent = document.getElementById('failurePercent');

    let badgeClass = 'success';
    if (result.success_probability < 50) badgeClass = 'danger';
    else if (result.success_probability < 70) badgeClass = 'moderate';

    statusBadge.className = `status-badge ${badgeClass}`;
    statusBadge.textContent = result.status;

    resultMessage.innerHTML = `<strong>${result.message}</strong>`;
    resultRecommendation.textContent = result.recommendation;

    const probability = result.success_probability;
    successBar.style.width = probability + '%';
    failureBar.style.width = (100 - probability) + '%';
    successPercent.textContent = probability.toFixed(1) + '%';
    failurePercent.textContent = (100 - probability).toFixed(1) + '%';

    document.getElementById('detailBackers').textContent = result.backers_count.toLocaleString();
    document.getElementById('detailGoal').textContent = '₹' + Math.round(result.goal_inr).toLocaleString('en-IN');
    document.getElementById('detailPledged').textContent = '₹' + Math.round(result.pledged_inr).toLocaleString('en-IN');
    document.getElementById('detailRatio').textContent = result.funding_ratio.toFixed(1) + '%';
    document.getElementById('detailCategory').textContent = result.category.toUpperCase();

    updateProbabilityChart(probability);

    resultContainer.style.display = 'block';
    resultContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

document.getElementById('predictionForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const backersCount = parseFloat(document.getElementById('backers').value);
    const goal = parseFloat(document.getElementById('goal').value);
    const usdPledged = parseFloat(document.getElementById('pledged').value);
    const category = document.getElementById('category').value;
    const staffPick = document.getElementById('staffPick').checked ? 1 : 0;

    try {
        const response = await fetch('/api/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                backers_count: backersCount,
                goal: goal,
                usd_pledged: usdPledged,
                category: category,
                staff_pick: staffPick
            })
        });

        if (!response.ok) {
            throw new Error('Prediction failed');
        }

        const result = await response.json();
        if (result.error) {
            throw new Error(result.error);
        }

        displayPredictionResult(result);

    } catch (error) {
        console.error('Error making prediction:', error);
        alert('Error making prediction.');
    }
});

document.addEventListener('DOMContentLoaded', loadCategories);
