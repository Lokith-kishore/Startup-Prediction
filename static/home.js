// Convert USD to INR (sample conversion rate)
const USD_TO_INR = 50;

function formatCurrency(value) {
    const inr = value * USD_TO_INR;
    if (inr >= 10000000) {
        return '₹' + (inr / 10000000).toFixed(2) + 'Cr';
    } else if (inr >= 100000) {
        return '₹' + (inr / 100000).toFixed(2) + 'L';
    } else {
        return '₹' + Math.round(inr).toLocaleString('en-IN');
    }
}

function updateHomeMetrics(data) {
    document.getElementById('successRate').textContent = data.success_rate.toFixed(2) + '%';
    document.getElementById('totalProjects').textContent = data.total_projects.toLocaleString();
    document.getElementById('modelAccuracy').textContent = (data.model_accuracy * 100).toFixed(2) + '%';
}

function createCategoryChart(data) {
    const categoryData = data.category_stats.success_rate;
    const categories = Object.entries(categoryData)
        .map(([key, value]) => {
            const catName = key.replace('is_', '').replace(/_/g, ' ');
            return {
                cat: catName,
                rate: parseFloat(value)
            };
        })
        .filter(c => !isNaN(c.rate))
        .sort((a, b) => b.rate - a.rate)
        .slice(0, 10);

    if (categories.length === 0) {
        return;
    }

    const ctx = document.getElementById('categoryChart');
    if (!ctx) return;

    new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: categories.map(c => c.cat.charAt(0).toUpperCase() + c.cat.slice(1)),
            datasets: [{
                label: 'Success Rate (%)',
                data: categories.map(c => c.rate),
                backgroundColor: 'rgba(102, 126, 234, 0.8)',
                borderColor: 'rgba(102, 126, 234, 1)',
                borderWidth: 2,
                borderRadius: 6
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        },
                        font: { size: 12 }
                    }
                }
            }
        }
    });
}

async function loadHome() {
    try {
        const response = await fetch('/api/analysis');
        const data = await response.json();
        updateHomeMetrics(data);
        createCategoryChart(data);
    } catch (error) {
        console.error('Error loading analysis data:', error);
    }
}

document.addEventListener('DOMContentLoaded', loadHome);
