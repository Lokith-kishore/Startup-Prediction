// Global variable to hold prediction chart
let probabilityChart = null;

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

// Fetch analysis data from backend
async function loadAnalysisData() {
    try {
        const response = await fetch('/api/analysis');
        const data = await response.json();
        
        // Populate category dropdown
        populateCategories(data.categories);
        
        updateMetrics(data);
        createCharts(data);
        createSampleGraphs();
    } catch (error) {
        console.error('Error loading analysis data:', error);
    }
}

function populateCategories(categories) {
    const categorySelect = document.getElementById('category');
    categorySelect.innerHTML = '<option value="">-- Select Category --</option>';
    
    // Convert underscore category names to readable format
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

function updateMetrics(data) {
    document.getElementById('successRate').textContent = data.success_rate.toFixed(2) + '%';
    document.getElementById('totalProjects').textContent = data.total_projects.toLocaleString();
    document.getElementById('avgSuccessGoal').textContent = formatCurrency(data.successful_avg_goal);
    document.getElementById('avgFailureGoal').textContent = formatCurrency(data.failed_avg_goal);
    document.getElementById('modelAccuracy').textContent = (data.model_accuracy * 100).toFixed(2) + '%';
    document.getElementById('successPledged').textContent = formatCurrency(data.successful_avg_pledged);
    document.getElementById('modelAcc').textContent = (data.model_accuracy * 100).toFixed(2) + '%';
    document.getElementById('modelMSE').textContent = data.model_mse.toFixed(3);
}

function createCharts(data) {
    try {
        createGoalChart(data);
    } catch (e) {
        console.error('Error creating goal chart:', e);
    }
    
    try {
        createFundingChart(data);
    } catch (e) {
        console.error('Error creating funding chart:', e);
    }
    
    try {
        createCategoryChart(data);
    } catch (e) {
        console.error('Error creating category chart:', e);
    }
    
    try {
        createCategoryGoalChart(data);
    } catch (e) {
        console.error('Error creating category goal chart:', e);
    }
}

function createGoalChart(data) {
    const ctx = document.getElementById('goalChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Successful', 'Failed'],
            datasets: [{
                label: 'Average Goal (INR)',
                data: [data.successful_avg_goal * USD_TO_INR, data.failed_avg_goal * USD_TO_INR],
                backgroundColor: [
                    'rgba(46, 204, 113, 0.8)',
                    'rgba(231, 76, 60, 0.8)'
                ],
                borderColor: [
                    'rgba(46, 204, 113, 1)',
                    'rgba(231, 76, 60, 1)'
                ],
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        font: { size: 13, weight: '600' },
                        padding: 15,
                        usePointStyle: true
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₹' + (value / 100000).toFixed(1) + 'L';
                        },
                        font: { size: 12 }
                    }
                }
            }
        }
    });
}

function createFundingChart(data) {
    const ctx = document.getElementById('fundingChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Successful', 'Failed'],
            datasets: [{
                label: 'Average Pledged (INR)',
                data: [data.successful_avg_pledged * USD_TO_INR, data.failed_avg_pledged * USD_TO_INR],
                backgroundColor: [
                    'rgba(46, 204, 113, 0.8)',
                    'rgba(231, 76, 60, 0.8)'
                ],
                borderColor: [
                    'rgba(46, 204, 113, 1)',
                    'rgba(231, 76, 60, 1)'
                ],
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        font: { size: 13, weight: '600' },
                        padding: 15,
                        usePointStyle: true
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₹' + (value / 100000).toFixed(1) + 'L';
                        },
                        font: { size: 12 }
                    }
                }
            }
        }
    });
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
        console.error('No category data available for chart');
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

function createCategoryGoalChart(data) {
    const categoryData = data.category_stats.avg_goal;
    const categories = Object.entries(categoryData)
        .map(([key, value]) => {
            const catName = key.replace('is_', '').replace(/_/g, ' ');
            return {
                cat: catName,
                goal: parseFloat(value)
            };
        })
        .filter(c => !isNaN(c.goal))
        .sort((a, b) => b.goal - a.goal)
        .slice(0, 10);

    if (categories.length === 0) {
        console.error('No category goal data available for chart');
        return;
    }

    const ctx = document.getElementById('categoryGoalChart');
    if (!ctx) return;
    
    new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: categories.map(c => c.cat.charAt(0).toUpperCase() + c.cat.slice(1)),
            datasets: [{
                label: 'Average Goal (INR)',
                data: categories.map(c => c.goal * USD_TO_INR),
                backgroundColor: 'rgba(240, 147, 251, 0.8)',
                borderColor: 'rgba(240, 147, 251, 1)',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₹' + (value / 100000).toFixed(1) + 'L';
                        },
                        font: { size: 12 }
                    }
                }
            }
        }
    });
}

// Create sample prediction graphs
function createSampleGraphs() {
    try {
        createPredictionDistributionChart();
    } catch (e) {
        console.error('Error creating prediction distribution chart:', e);
    }
    
    try {
        createSuccessProbabilityChart();
    } catch (e) {
        console.error('Error creating success probability chart:', e);
    }
}

function createPredictionDistributionChart() {
    const ctx = document.getElementById('predictionDistributionChart');
    if (!ctx) return;
    
    // Sample prediction data
    const predictions = [
        { probability: 85, category: 'Games', backers: 200 },
        { probability: 72, category: 'Technology', backers: 150 },
        { probability: 64, category: 'Design', backers: 120 },
        { probability: 91, category: 'Music', backers: 250 },
        { probability: 58, category: 'Fashion', backers: 80 },
        { probability: 78, category: 'Film & Video', backers: 180 },
        { probability: 68, category: 'Food', backers: 110 },
        { probability: 82, category: 'Art', backers: 140 }
    ];
    
    const getColor = (prob) => {
        if (prob >= 80) return 'rgba(46, 204, 113, 0.8)';
        if (prob >= 70) return 'rgba(52, 152, 219, 0.8)';
        if (prob >= 60) return 'rgba(155, 89, 182, 0.8)';
        return 'rgba(231, 76, 60, 0.8)';
    };

    new Chart(ctx.getContext('2d'), {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Sample Projects',
                data: predictions.map(p => ({ x: p.backers, y: p.probability, label: p.category })),
                backgroundColor: predictions.map(p => getColor(p.probability)),
                borderColor: predictions.map(p => getColor(p.probability)),
                borderWidth: 2,
                pointRadius: 8,
                pointHoverRadius: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        font: { size: 12, weight: '600' },
                        padding: 15
                    }
                },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const idx = context.dataIndex;
                            return `${predictions[idx].category}: ${context.parsed.y.toFixed(1)}% success`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Number of Backers',
                        font: { size: 13, weight: '600' }
                    },
                    ticks: { font: { size: 12 } }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Success Probability (%)',
                        font: { size: 13, weight: '600' }
                    },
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

function createSuccessProbabilityChart() {
    const ctx = document.getElementById('successProbabilityChart');
    if (!ctx) return;

    const goalRanges = ['₹5-10L', '₹10-20L', '₹20-50L', '₹50-100L', '₹100L+'];
    const successRates = [85, 72, 58, 38, 18];
    const projectCounts = [245, 580, 890, 420, 211];

    new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: goalRanges,
            datasets: [{
                label: 'Success Probability (%)',
                data: successRates,
                backgroundColor: [
                    'rgba(46, 204, 113, 0.8)',
                    'rgba(52, 152, 219, 0.8)',
                    'rgba(155, 89, 182, 0.8)',
                    'rgba(230, 126, 34, 0.8)',
                    'rgba(231, 76, 60, 0.8)'
                ],
                borderColor: [
                    'rgba(46, 204, 113, 1)',
                    'rgba(52, 152, 219, 1)',
                    'rgba(155, 89, 182, 1)',
                    'rgba(230, 126, 34, 1)',
                    'rgba(231, 76, 60, 1)'
                ],
                borderWidth: 2,
                borderRadius: 8,
                yAxisID: 'y'
            }, {
                label: 'Number of Projects',
                data: projectCounts,
                backgroundColor: 'rgba(149, 165, 166, 0.3)',
                borderColor: 'rgba(149, 165, 166, 1)',
                borderWidth: 1,
                type: 'line',
                yAxisID: 'y1',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        font: { size: 12, weight: '600' },
                        padding: 15,
                        usePointStyle: true
                    }
                }
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Success Probability (%)',
                        font: { size: 12, weight: '600' }
                    },
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        },
                        font: { size: 11 }
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Number of Projects',
                        font: { size: 12, weight: '600' }
                    },
                    grid: {
                        drawOnChartArea: false
                    },
                    ticks: {
                        font: { size: 11 }
                    }
                }
            }
        }
    });
}

// Handle prediction form submission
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
        alert('Error making prediction.\n\nPlease ensure:\n- All fields are filled\n- Category is selected\n- Values are positive numbers');
    }
});

function displayPredictionResult(result) {
    const resultContainer = document.getElementById('resultContainer');
    const resultMessage = document.getElementById('resultMessage');
    const resultRecommendation = document.getElementById('resultRecommendation');
    const statusBadge = document.getElementById('statusBadge');
    const successBar = document.getElementById('successBar');
    const failureBar = document.getElementById('failureBar');
    const successPercent = document.getElementById('successPercent');
    const failurePercent = document.getElementById('failurePercent');
    
    // Update status badge
    let badgeClass = 'success';
    if (result.success_probability < 50) badgeClass = 'danger';
    else if (result.success_probability < 70) badgeClass = 'moderate';
    
    statusBadge.className = `status-badge ${badgeClass}`;
    statusBadge.textContent = result.status;
    
    // Update message
    resultMessage.innerHTML = `<strong>${result.message}</strong>`;
    resultRecommendation.textContent = result.recommendation;
    
    // Update progress bars
    const probability = result.success_probability;
    successBar.style.width = probability + '%';
    failureBar.style.width = (100 - probability) + '%';
    successPercent.textContent = probability.toFixed(1) + '%';
    failurePercent.textContent = (100 - probability).toFixed(1) + '%';
    
    // Update project details
    document.getElementById('detailBackers').textContent = result.backers_count.toLocaleString();
    document.getElementById('detailGoal').textContent = '₹' + Math.round(result.goal_inr).toLocaleString('en-IN');
    document.getElementById('detailPledged').textContent = '₹' + Math.round(result.pledged_inr).toLocaleString('en-IN');
    document.getElementById('detailRatio').textContent = result.funding_ratio.toFixed(1) + '%';
    document.getElementById('detailCategory').textContent = result.category.toUpperCase();
    
    // Update chart
    updateProbabilityChart(probability);
    
    // Show result container
    resultContainer.style.display = 'block';
    resultContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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

// Load data when page is ready
document.addEventListener('DOMContentLoaded', loadAnalysisData);
