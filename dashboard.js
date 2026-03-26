// dashboard.js

document.addEventListener('DOMContentLoaded', async () => {
  const userId = localStorage.getItem('__clouddeck_uid');
  if (!userId) {
    // Not logged in, redirect to home
    window.location.href = 'index.html';
    return;
  }

  try {
    const res = await fetch(`/api/user?id=${userId}`);
    const data = await res.json();
    
    if (res.ok && data.user) {
      populateDashboard(data.user);
    } else {
      localStorage.removeItem('__clouddeck_uid');
      window.location.href = 'index.html';
    }
  } catch (err) {
    console.error(err);
    showToast('Failed to load user data', 'error');
  }
});

function populateDashboard(user) {
  // Setup user details
  document.getElementById('nav-name').textContent = user.name;
  document.getElementById('nav-email').textContent = user.email;
  document.getElementById('nav-avatar').textContent = user.name.charAt(0).toUpperCase();
  document.getElementById('welcome-name').textContent = user.name;
  
  const plans = user.plans || [];
  
  // Setup stats
  document.getElementById('stat-instances').textContent = plans.length;
  const totalCost = plans.reduce((acc, plan) => acc + (plan.price || 0), 0);
  document.getElementById('stat-cost').textContent = `$${totalCost.toFixed(2)}`;

  const grid = document.getElementById('resources-grid');
  const emptyState = document.getElementById('empty-state');
  
  if (plans.length === 0) {
    grid.style.display = 'none';
    emptyState.style.display = 'block';
  } else {
    emptyState.style.display = 'none';
    grid.innerHTML = '';
    
    plans.forEach(plan => {
      // Fake metrics
      const cpu = Math.floor(Math.random() * 30 + 10);
      const ram = Math.floor(Math.random() * 40 + 20);
      const ip = `192.168.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}`;
      const date = new Date(plan.purchasedAt).toLocaleDateString();

      const card = document.createElement('div');
      card.className = 'resource-card glass';
      card.innerHTML = `
        <div class="rc-head">
          <div>
            <div class="rc-title">🖥️ ${plan.planName} VM</div>
            <div class="rc-type">${plan.planId} · Launched ${date}</div>
          </div>
          <div class="status-badge active"><span class="status-dot"></span> Active</div>
        </div>
        
        <div class="rc-specs">
          <div class="spec-item"><span class="sp-lbl">Public IP</span><span class="sp-val">${ip}</span></div>
          <div class="spec-item"><span class="sp-lbl">Region</span><span class="sp-val">ap-south-1</span></div>
        </div>
        
        <div class="rc-metrics">
          <div class="m-row">
            <span class="m-lbl">CPU</span>
            <div class="m-bar-bg"><div class="m-bar" style="width: ${cpu}%; background: var(--purple)"></div></div>
            <span class="m-lbl" style="text-align:right">${cpu}%</span>
          </div>
          <div class="m-row">
            <span class="m-lbl">RAM</span>
            <div class="m-bar-bg"><div class="m-bar" style="width: ${ram}%; background: var(--green)"></div></div>
            <span class="m-lbl" style="text-align:right">${ram}%</span>
          </div>
        </div>
        
        <div class="rc-actions">
          <button class="r-btn" onclick="openTerminal('${ip}')">SSH Connect</button>
          <button class="r-btn primary">Manage</button>
        </div>
      `;
      grid.appendChild(card);
    });
  }
}

function logout() {
  localStorage.removeItem('__clouddeck_uid');
  window.location.href = 'index.html';
}

function openTerminal(ip) {
  const overlay = document.getElementById('terminal-overlay');
  overlay.classList.add('open');
  document.getElementById('terminal-title').textContent = `SSH: root@${ip}`;
  const tb = document.getElementById('terminal-body');
  tb.innerHTML = '';
  tb.innerHTML += `<div class="term-line" style="color:var(--text-dim)">Connecting to ${ip}...</div>`;
  setTimeout(() => {
    tb.innerHTML += `<div class="term-line" style="color:var(--green)">Welcome to Ubuntu 22.04.2 LTS (GNU/Linux 5.15.0-76-generic x86_64)</div>`;
    tb.innerHTML += `<div class="term-line">System load:  0.08               Processes:           112</div>`;
    tb.innerHTML += `<div class="term-line">Usage of /:   18.4% of 28.89GB   Users logged in:     1</div>`;
  }, 600);
}

function closeTerminal() {
  document.getElementById('terminal-overlay').classList.remove('open');
}

document.getElementById('terminal-input').addEventListener('keypress', function(e) {
  if (e.key === 'Enter') {
    const val = this.value.trim();
    if (!val) return;
    
    const tb = document.getElementById('terminal-body');
    tb.innerHTML += `<div class="term-line"><span class="prompt">root@vm-ubuntu:~$</span> ${val}</div>`;
    
    if (val === 'clear') {
      tb.innerHTML = '';
    } else if (val === 'exit') {
      closeTerminal();
    } else {
      setTimeout(() => {
        tb.innerHTML += `<div class="term-line" style="color:var(--text-dim)">bash: ${val.split(' ')[0]}: command executed successfully (simulated)</div>`;
        tb.scrollTop = tb.scrollHeight;
      }, 300);
    }
    
    this.value = '';
    tb.scrollTop = tb.scrollHeight;
  }
});

function showToast(msg, type = 'success') {
  let container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span> ${msg}`;
  container.appendChild(toast);
  setTimeout(() => { 
    toast.style.opacity = '0'; 
    toast.style.transform = 'translateX(20px)'; 
    toast.style.transition = '0.3s'; 
    setTimeout(() => toast.remove(), 300); 
  }, 3000);
}
