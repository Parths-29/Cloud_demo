/* ═══════════════════════════════════════════════════════
   vm-demo.js — Virtual Machine Simulation
   ═══════════════════════════════════════════════════════ */

const vmDemo = (() => {
  let running = false;
  let metricsInterval = null;
  const terminal = () => document.getElementById('vm-terminal');

  const specs = {
    't2.micro':   { cpu: 1,  ram: '1 GB',   cost: '$0.0116/hr', monthly: '~$8.47/month' },
    't3.medium':  { cpu: 2,  ram: '4 GB',   cost: '$0.0416/hr', monthly: '~$30.37/month' },
    'c5.xlarge':  { cpu: 4,  ram: '8 GB',   cost: '$0.1700/hr', monthly: '~$124.10/month' },
    'm5.2xlarge': { cpu: 8,  ram: '32 GB',  cost: '$0.3840/hr', monthly: '~$280.32/month' },
  };

  document.getElementById('vm-type').addEventListener('change', function() {
    const s = specs[this.value];
    document.getElementById('spec-cpu').textContent = s.cpu;
    document.getElementById('spec-ram').textContent = s.ram;
    document.getElementById('vm-cost').textContent = s.cost;
    document.querySelector('.cost-sub').textContent = s.monthly;
  });

  function addLine(text, cls = '', el = terminal()) {
    const div = document.createElement('div');
    div.className = 'term-line' + (cls ? ' ' + cls : '');
    div.innerHTML = text;
    el.appendChild(div);
    el.scrollTop = el.scrollHeight;
  }

  function addCmd(cmd, el = terminal()) {
    addLine(`<span class="term-prompt">$</span> <span class="term-cmd">${cmd}</span>`, '', el);
  }

  async function typeLines(lines, el, delay = 70) {
    for (const [text, cls, wait] of lines) {
      await sleep(wait !== undefined ? wait : delay);
      addLine(text, cls, el);
      if (el) el.scrollTop = el.scrollHeight;
    }
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  function setBadge(text, cls) {
    const b = document.getElementById('vm-status-badge');
    b.textContent = text;
    b.className = 'vm-status-badge ' + cls;
  }

  async function launch() {
    if (running) return;
    const type = document.getElementById('vm-type').value;
    const os   = document.getElementById('vm-os').value;
    const region = document.getElementById('vm-region').value;
    const osMap = { ubuntu: 'Ubuntu 22.04 LTS', amazon: 'Amazon Linux 2023', centos: 'CentOS Stream 9', windows: 'Windows Server 2022' };
    const s = specs[type];

    document.getElementById('vm-launch-btn').disabled = true;
    setBadge('Launching…', 'starting');
    document.getElementById('vm-terminal-title').textContent = `ec2-${type} — launching`;
    terminal().innerHTML = '';

    addCmd(`aws ec2 run-instances --image-id ami-0abc1234 --instance-type ${type} --region ${region}`);
    await sleep(400);
    addLine('⠋ Requesting instance reservation…', 'term-output yellow');
    await sleep(600);
    addLine('✓ Reservation granted: r-0a1b2c3d4e5f', 'term-output green');
    await sleep(300);
    addLine(`Instance type: ${type} (${s.cpu} vCPU / ${s.ram})`, 'term-output dim');
    await sleep(200);
    addLine(`Operating System: ${osMap[os]}`, 'term-output dim');
    await sleep(200);
    addLine(`Region: ${region} | AZ: ${region}a`, 'term-output dim');
    await sleep(500);

    addCmd('# Allocating resources…');
    const steps = [
      ['⠹ Provisioning storage volume (30 GB gp3)…', 'term-output yellow', 400],
      ['✓ EBS volume vol-0f1d2e3c4b5a attached', 'term-output green', 200],
      ['⠹ Assigning Elastic IP…', 'term-output yellow', 300],
      ['✓ Public IP: 54.201.48.112', 'term-output green', 200],
      ['⠹ Configuring security group (SSH 22, HTTP 80, HTTPS 443)…', 'term-output yellow', 400],
      ['✓ Security group sg-0a9b8c7d applied', 'term-output green', 200],
      ['⠹ Injecting SSH key pair (ec2-demo-key.pem)…', 'term-output yellow', 300],
      ['✓ Key pair injected successfully', 'term-output green', 200],
    ];
    await typeLines(steps);

    setBadge('Booting…', 'starting');
    await sleep(300);
    addLine('', 'term-output');
    addLine('🔄 BIOS POST sequence…', 'term-output cyan', 0);

    const bootLines = [
      [`[    0.000000] Linux version 5.15.0-1034-aws (${osMap[os]})`, 'term-output dim', 120],
      ['[    0.200000] ACPI: BIOS_TABLE_SIZE=32768 ACPI: IRQ0 used by override.', 'term-output dim', 80],
      ['[    0.401000] PCI: Using configuration type 1 for base access', 'term-output dim', 80],
      ['[    1.202000] NET: Registered PF_INET6 protocol family', 'term-output dim', 90],
      ['[    1.802000] systemd[1]: Detected virtualization xen.', 'term-output dim', 100],
      ['[    2.300000] systemd[1]: Reached target Network (Pre).', 'term-output dim', 120],
      ['[    3.100000] cloud-init[420]: Cloud-init v23.1 starting up…', 'term-output yellow', 150],
      ['[    4.200000] cloud-init[420]: Fetching metadata from IMDSv2…', 'term-output yellow', 200],
      ['[    5.100000] cloud-init[420]: ✓ User data executed', 'term-output green', 200],
      ['[    6.800000] systemd[1]: Started OpenSSH server daemon.', 'term-output green', 250],
      ['[    7.200000] systemd[1]: Reached target Multi-User System.', 'term-output green', 200],
    ];
    await typeLines(bootLines);

    await sleep(300);
    addLine('', 'term-output');
    addLine('═══════════════════════════════════════', 'term-output dim', 0);
    addLine('  Instance successfully launched! 🚀', 'term-output bold', 0);
    addLine('═══════════════════════════════════════', 'term-output dim', 0);
    addLine(`  Instance ID:  i-${Math.random().toString(16).slice(2,13)}`, 'term-output green', 0);
    addLine(`  Public IPv4:  54.201.48.112`, 'term-output green', 0);
    addLine(`  Status:       running`, 'term-output green', 0);
    addLine(`  Launch time:  ${new Date().toISOString()}`, 'term-output dim', 0);
    addLine('═══════════════════════════════════════', 'term-output dim', 0);

    running = true;
    setBadge('Running', 'running');
    document.getElementById('vm-terminal-title').textContent = `i-${Math.random().toString(16).slice(2,10)} — running`;
    document.getElementById('vm-stop-btn').disabled = false;
    document.getElementById('vm-ssh-btn').disabled = false;
    document.getElementById('vm-launch-btn').disabled = true;

    // Show metrics
    document.getElementById('vm-metrics-row').style.display = 'grid';
    startMetrics();
    logCW(`[EC2] Instance launched: type=${type} region=${region}`);
    showToast('✓ VM instance launched successfully', 'success');
  }

  function startMetrics() {
    if (metricsInterval) clearInterval(metricsInterval);
    metricsInterval = setInterval(() => {
      const cpu = 15 + Math.random() * 45;
      const ram = 30 + Math.random() * 40;
      const net = 20 + Math.random() * 60;
      const disk = 5 + Math.random() * 30;
      animateBar('bar-cpu', 'val-cpu', cpu, '%');
      animateBar('bar-ram', 'val-ram', ram, '%');
      animateBar('bar-net', 'val-net', net, ' MB/s');
      animateBar('bar-disk', 'val-disk', disk, ' MB/s');
    }, 2000);
  }

  function animateBar(barId, valId, val, unit) {
    const bar = document.getElementById(barId);
    const valEl = document.getElementById(valId);
    if (bar) bar.style.width = val + '%';
    if (valEl) valEl.textContent = val.toFixed(1) + unit;
  }

  async function stop() {
    if (!running) return;
    running = false;
    if (metricsInterval) { clearInterval(metricsInterval); metricsInterval = null; }
    setBadge('Terminating…', 'starting');
    addLine('', 'term-output');
    addCmd('aws ec2 terminate-instances --instance-ids i-0abc1234defgh');
    await sleep(300);
    addLine('⠹ Sending shutdown signal…', 'term-output yellow');
    await sleep(600);
    addLine('⠹ Draining connections…', 'term-output yellow');
    await sleep(500);
    addLine('⠹ Detaching EBS volume…', 'term-output yellow');
    await sleep(600);
    addLine('✓ Instance terminated.', 'term-output green');
    addLine('✓ Associated resources released.', 'term-output green');

    setBadge('Stopped', '');
    document.getElementById('vm-launch-btn').disabled = false;
    document.getElementById('vm-stop-btn').disabled = true;
    document.getElementById('vm-ssh-btn').disabled = true;
    animateBar('bar-cpu', 'val-cpu', 0, '%');
    animateBar('bar-ram', 'val-ram', 0, '%');
    animateBar('bar-net', 'val-net', 0, ' MB/s');
    animateBar('bar-disk', 'val-disk', 0, ' MB/s');
    logCW('[EC2] Instance terminated. Resources released.');
    showToast('Instance terminated.', 'error');
  }

  async function ssh() {
    addLine('', 'term-output');
    addCmd('ssh -i ec2-demo-key.pem ubuntu@54.201.48.112');
    await sleep(400);
    addLine('Warning: Permanently added \'54.201.48.112\' to known hosts.', 'term-output yellow');
    await sleep(600);
    addLine('', 'term-output');
    addLine('Welcome to Ubuntu 22.04.3 LTS (GNU/Linux 5.15.0-1034-aws x86_64)', 'term-output green');
    addLine('', 'term-output');
    addLine(' * Documentation: https://help.ubuntu.com', 'term-output dim');
    addLine(' * System information as of ' + new Date().toUTCString(), 'term-output dim');
    addLine('   System load:  0.10              Processes:          98', 'term-output dim');
    addLine('   Usage of /:   31.2% of 29.36GB  Users logged in:    0', 'term-output dim');
    addLine('   Memory usage: 38%               IPv4 address: 54.201.48.112', 'term-output dim');
    addLine('', 'term-output');
    addLine('<span class="term-prompt">ubuntu@ip-54-201-48-112:~$</span> <span class="cursor"></span>', '');
    showToast('SSH session established', 'success');
  }

  return { launch, stop, ssh };
})();
