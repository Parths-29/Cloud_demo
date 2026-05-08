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

// --- VM Console Logic ---
let vmHistory = [];
let vmHistoryIdx = -1;
let currentVmIp = '';

function openTerminal(ip) {
  currentVmIp = ip;
  document.getElementById('vm-backdrop').classList.add('open');
  document.getElementById('vm-panel').classList.add('open');
  
  // Set Hostnames
  const shortIp = ip.replace(/\./g, '-');
  document.getElementById('vm-title').textContent = `instance-${shortIp}`;
  document.getElementById('vm-header-ip').textContent = ip;
  document.getElementById('vm-prompt-host').textContent = `ip-${shortIp}`;
  
  const tb = document.getElementById('terminal-body');
  tb.innerHTML = '';
  document.getElementById('terminal-input').value = '';
  
  // Boot Sequence
  tb.innerHTML += `<div class="vt-line vt-boot">Initializing CloudDeck Hypervisor...</div>`;
  setTimeout(() => tb.innerHTML += `<div class="vt-line vt-boot">Mounting virtual volumes... <span class="vt-boot-ok">[OK]</span></div>`, 300);
  setTimeout(() => tb.innerHTML += `<div class="vt-line vt-boot">Starting network interfaces... <span class="vt-boot-ok">[OK]</span></div>`, 600);
  setTimeout(() => tb.innerHTML += `<div class="vt-line vt-boot">Starting SSH daemon... <span class="vt-boot-ok">[OK]</span></div>`, 900);
  setTimeout(() => {
    tb.innerHTML += `<br><div class="vt-line vt-ok">Welcome to Ubuntu 22.04.2 LTS (GNU/Linux 5.15.0-76-generic x86_64)</div>`;
    tb.innerHTML += `<div class="vt-line"> * Documentation:  https://help.ubuntu.com</div>`;
    tb.innerHTML += `<div class="vt-line"> * Management:     https://landscape.canonical.com</div>`;
    tb.innerHTML += `<div class="vt-line"> * Support:        https://ubuntu.com/advantage</div><br>`;
    tb.innerHTML += `<div class="vt-line">System information as of ${new Date().toUTCString()}</div>`;
    tb.innerHTML += `<div class="vt-line">  System load:  0.08               Processes:           112</div>`;
    tb.innerHTML += `<div class="vt-line">  Usage of /:   18.4% of 28.89GB   Users logged in:     1</div>`;
    tb.innerHTML += `<div class="vt-line">  Memory usage: 14%                IPv4 address for eth0: ${ip}</div><br>`;
    tb.innerHTML += `<div class="vt-line">Last login: ${new Date(Date.now() - 86400000).toUTCString()} from 203.0.113.42</div>`;
    tb.scrollTop = tb.scrollHeight;
    document.getElementById('terminal-input').focus();
  }, 1300);
  
  startVmMeters();
}

function closeTerminal() {
  document.getElementById('vm-backdrop').classList.remove('open');
  document.getElementById('vm-panel').classList.remove('open');
  stopVmMeters();
}

// Simulated live meters
let vmMeterInterval;
function startVmMeters() {
  vmMeterInterval = setInterval(() => {
    const cpu = Math.floor(Math.random() * 15 + 1);
    const ram = Math.floor(Math.random() * 5 + 12);
    document.getElementById('vm-cpu-fill').style.width = cpu + '%';
    document.getElementById('vm-cpu-val').textContent = cpu + '%';
    document.getElementById('vm-ram-fill').style.width = ram + '%';
    document.getElementById('vm-ram-val').textContent = ram + '%';
  }, 2000);
}
function stopVmMeters() {
  clearInterval(vmMeterInterval);
}

document.getElementById('terminal-input').addEventListener('keydown', function(e) {
  const tb = document.getElementById('terminal-body');
  
  if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (vmHistoryIdx < vmHistory.length - 1) {
      vmHistoryIdx++;
      this.value = vmHistory[vmHistory.length - 1 - vmHistoryIdx];
    }
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (vmHistoryIdx > 0) {
      vmHistoryIdx--;
      this.value = vmHistory[vmHistory.length - 1 - vmHistoryIdx];
    } else if (vmHistoryIdx === 0) {
      vmHistoryIdx = -1;
      this.value = '';
    }
  } else if (e.key === 'Enter') {
    const val = this.value.trim();
    const host = document.getElementById('vm-prompt-host').textContent;
    tb.innerHTML += `<div class="vt-line"><span class="vt-prompt">root@${host}:~#</span> <span class="vt-cmd">${val}</span></div>`;
    
    if (val) {
      vmHistory.push(val);
      vmHistoryIdx = -1;
      processVmCommand(val, tb);
    }
    
    this.value = '';
    tb.scrollTop = tb.scrollHeight;
  } else if (e.key === 'Tab') {
    e.preventDefault();
    const v = this.value;
    if (v === 'su') this.value = 'sudo apt update ';
    if (v === 'c') this.value = 'clear';
    if (v === 'e') this.value = 'exit';
  }
});

function processVmCommand(cmdStr, tb) {
  const args = cmdStr.split(' ').filter(Boolean);
  const cmd = args[0].toLowerCase();
  
  let out = '';
  switch(cmd) {
    case 'clear':
      tb.innerHTML = '';
      return;
    case 'exit':
      closeTerminal();
      return;
    case 'ls':
      out = args.includes('-la') || args.includes('-l') 
        ? `<span class="vt-info">drwxr-xr-x 1 root root 4096 Mar 26 12:00 .</span>\n<span class="vt-info">drwxr-xr-x 1 root root 4096 Mar 26 12:00 ..</span>\n-rw-r--r-- 1 root root   24 Mar 26 12:01 .bash_history\n-rw-r--r-- 1 root root 3106 Oct 15  2021 .bashrc\n<span class="vt-info">drwx------ 1 root root 4096 Mar 26 12:00 .cache</span>\n-rw-r--r-- 1 root root  161 Jul  9  2019 .profile\n<span class="vt-info">drwx------ 1 root root 4096 Mar 26 12:00 .ssh</span>`
        : `<span class="vt-info">.ssh</span> <span class="vt-info">.cache</span> .bash_history .bashrc .profile`;
      break;
    case 'pwd':
      out = '/root'; break;
    case 'whoami':
      out = 'root'; break;
    case 'uname':
      out = args.includes('-a') ? 'Linux clouddeck-vm 5.15.0-76-generic #83-Ubuntu SMP Thu Jun 15 19:16:32 UTC 2023 x86_64 x86_64 x86_64 GNU/Linux' : 'Linux'; break;
    case 'cat':
      if (args[1] === '/etc/os-release') {
        out = 'PRETTY_NAME="Ubuntu 22.04.2 LTS"\nNAME="Ubuntu"\nVERSION_ID="22.04"\nVERSION="22.04.2 LTS (Jammy Jellyfish)"';
      } else {
        out = `cat: ${args[1]}: No such file or directory`;
      }
      break;
    case 'ping':
      if (!args[1]) { out = 'ping: usage error: Destination address required'; break; }
      out = `PING ${args[1]} (142.250.190.46) 56(84) bytes of data.\n64 bytes from 142.250.190.46: icmp_seq=1 ttl=115 time=14.2 ms\n64 bytes from 142.250.190.46: icmp_seq=2 ttl=115 time=13.8 ms\n64 bytes from 142.250.190.46: icmp_seq=3 ttl=115 time=14.1 ms`;
      break;
    case 'top':
    case 'htop':
      out = `top - 12:34:56 up 10 days,  4:21,  1 user,  load average: 0.08, 0.03, 0.01\nTasks: 112 total,   1 running, 111 sleeping,   0 stopped,   0 zombie\n%Cpu(s):  1.5 us,  0.5 sy,  0.0 ni, 97.8 id,  0.2 wa,  0.0 hi,  0.0 si,  0.0 st\nMiB Mem :    980.9 total,    142.5 free,    256.3 used,    582.1 buff/cache\n\n  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n    1 root      20   0  169420  11476   8216 S   0.0   1.1   0:15.34 systemd\n  654 root      20   0   23480   4560   3412 S   0.0   0.5   0:00.82 sshd\n 1024 root      20   0    8316   3412   2816 R   2.3   0.3   0:00.04 top`;
      break;
    case 'df':
      out = `Filesystem      Size  Used Avail Use% Mounted on\ntmpfs            99M  1.1M   98M   2% /run\n/dev/sda1        29G  5.4G   24G  19% /\ntmpfs           491M     0  491M   0% /dev/shm`;
      break;
    case 'free':
      out = `               total        used        free      shared  buff/cache   available\nMem:          980904      256312      142512        1248      582080      601132\nSwap:              0           0           0`;
      break;
    case 'history':
      out = vmHistory.map((h, i) => `  ${i+1}  ${h}`).join('\\n');
      break;
    case 'python3':
    case 'python':
      if (args[1] === '--version') out = 'Python 3.10.12';
      else out = 'Python 3.10.12 (main, Jun 11 2023, 05:26:28) [GCC 11.4.0] on linux\nType "help" for more information.\n>>> Use Ctrl+D to exit (Simulation)';
      break;
    case 'node':
      if (args.includes('--version') || args.includes('-v')) out = 'v18.17.0';
      else out = 'Welcome to Node.js v18.17.0.\nType ".help" for more information.\n> (Simulation)';
      break;
    case 'docker':
      if (args[1] === 'ps') out = 'CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES';
      else out = 'Docker version 24.0.5, build 24.0.5-0ubuntu1~22.04.1';
      break;
    case 'sudo':
    case 'apt':
    case 'apt-get':
      if (args.includes('update')) {
        out = `Hit:1 http://archive.ubuntu.com/ubuntu jammy InRelease\nGet:2 http://security.ubuntu.com/ubuntu jammy-security InRelease [110 kB]\nFetched 110 kB in 1s (121 kB/s)\nReading package lists... Done`;
      } else if (args.includes('install')) {
        const pkg = args[args.length - 1];
        out = `Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\nThe following NEW packages will be installed:\n  ${pkg}\n0 upgraded, 1 newly installed, 0 to remove and 4 not upgraded.\nInst ${pkg} (1.0.0 Ubuntu:22.04/jammy [amd64])\nConf ${pkg} (1.0.0 Ubuntu:22.04/jammy [amd64])`;
      } else {
        out = 'apt 2.4.10 (amd64)';
      }
      break;
    case 'curl':
      if (args[1] === 'ifconfig.me') out = currentVmIp;
      else out = `curl: (7) Failed to connect to ${args[1] || 'URL'} port 80: Connection refused`;
      break;
    default:
      out = `<span class="vt-err">${cmd}: command not found</span>`;
  }
  
  if (out) {
    tb.innerHTML += `<div class="vt-line vt-out">\${out}</div>`;
  }
}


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
