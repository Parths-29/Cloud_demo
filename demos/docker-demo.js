/* ═══════════════════════════════════════════════════════
   docker-demo.js — Docker Container Simulation
   ═══════════════════════════════════════════════════════ */

const dockerDemo = (() => {
  let containerId = null;
  const terminal = () => document.getElementById('docker-terminal');

  const imageData = {
    nginx:    { layers: 5, size: '23.4 MB',  tag: 'nginx:alpine',    port: '80/tcp' },
    node:     { layers: 7, size: '180.2 MB', tag: 'node:18-alpine',  port: '3000/tcp' },
    python:   { layers: 6, size: '130.8 MB', tag: 'python:3.11-slim',port: '5000/tcp' },
    postgres: { layers: 8, size: '240.1 MB', tag: 'postgres:15-alpine', port: '5432/tcp' },
    redis:    { layers: 4, size: '32.7 MB',  tag: 'redis:7-alpine',  port: '6379/tcp' },
  };

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
  function rndHash() { return Math.random().toString(16).slice(2, 14); }
  function rndShort() { return Math.random().toString(16).slice(2, 10); }

  function addLine(text, cls = '') {
    const el = terminal();
    const div = document.createElement('div');
    div.className = 'term-line' + (cls ? ' ' + cls : '');
    div.innerHTML = text;
    el.appendChild(div);
    el.scrollTop = el.scrollHeight;
  }

  function addCmd(cmd) {
    addLine(`<span class="term-prompt">$</span> <span class="term-cmd">${cmd}</span>`);
  }

  function setBadge(text, cls) {
    const b = document.getElementById('docker-status-badge');
    b.textContent = text;
    b.className = 'vm-status-badge ' + cls;
  }

  function showLayers(img, progress) {
    const container = document.getElementById('docker-layers');
    const list = document.getElementById('layers-list');
    container.style.display = 'block';
    list.innerHTML = '';
    const layerNames = [
      'base-alpine-3.18', 'lib-musl-1.2.4', 'lib-ssl-3.1.2',
      'app-runtime', 'config-layer', 'entrypoint', 'metadata', 'label-layer'
    ].slice(0, img.layers);
    layerNames.forEach((name, i) => {
      const div = document.createElement('div');
      div.className = 'layer-item';
      const statusIcon = document.createElement('div');
      statusIcon.className = 'layer-status-icon' + (i < progress ? ' done' : i === progress ? ' loading' : '');
      const hash = document.createElement('span');
      hash.className = 'layer-hash';
      hash.textContent = rndHash().slice(0,8) + ':';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = name;
      const sizeSpan = document.createElement('span');
      sizeSpan.className = 'layer-size';
      sizeSpan.textContent = (Math.random() * 20 + 2).toFixed(1) + ' MB';
      div.append(statusIcon, hash, nameSpan, sizeSpan);
      list.appendChild(div);
    });
  }

  async function pull() {
    const imageKey = document.getElementById('docker-image').value;
    const portMap = document.getElementById('docker-port').value || '8080:80';
    const name = document.getElementById('docker-name').value || 'my-service';
    const env = document.getElementById('docker-env').value;
    const img = imageData[imageKey];

    document.getElementById('docker-pull-btn').disabled = true;
    setBadge('Pulling…', 'starting');
    terminal().innerHTML = '';

    addCmd(`docker pull ${img.tag}`);
    await sleep(300);
    addLine(`Using default tag: latest`, 'term-output dim');
    addLine(`latest: Pulling from library/${imageKey}`, 'term-output');

    // Simulate layer pulls
    const hashes = Array.from({length: img.layers}, () => rndHash().slice(0,12));
    for (let i = 0; i < img.layers; i++) {
      showLayers(img, i);
      addLine(`${hashes[i]}: Pulling fs layer`, 'term-output yellow');
      await sleep(200);
      addLine(`${hashes[i]}: Download complete`, 'term-output green');
      await sleep(150);
    }
    showLayers(img, img.layers);
    await sleep(300);
    addLine(`Digest: sha256:${rndHash()}${rndHash()}${rndHash()}`, 'term-output dim');
    addLine(`Status: Downloaded newer image for ${img.tag}`, 'term-output green');
    addLine(`${img.tag}: ${img.size}`, 'term-output dim');

    await sleep(400);
    addLine('', '');
    addCmd(`docker run -d --name ${name} -p ${portMap} -e ${env} ${img.tag}`);
    await sleep(300);
    setBadge('Starting…', 'starting');
    addLine('⠹ Creating container filesystem…', 'term-output yellow');
    await sleep(400);
    addLine('⠹ Mounting volumes…', 'term-output yellow');
    await sleep(300);
    addLine('⠹ Setting up network bridge (bridge0)…', 'term-output yellow');
    await sleep(400);
    addLine('⠹ Injecting environment variables…', 'term-output yellow');
    await sleep(300);
    addLine('⠹ Starting entrypoint…', 'term-output yellow');
    await sleep(500);

    containerId = rndShort();
    addLine(containerId + 'a1b2c3d4e5f6', 'term-output green');
    addLine('', '');
    addLine(`✓ Container "${name}" is running`, 'term-output green');
    addLine(`  Container ID: ${containerId}a1b2c3d4e5f6`, 'term-output dim');
    addLine(`  Image:        ${img.tag}`, 'term-output dim');
    addLine(`  Port:         ${portMap} → ${img.port}`, 'term-output dim');
    addLine(`  Network:      bridge (172.17.0.${Math.floor(Math.random()*200+2)})`, 'term-output dim');
    addLine(`  Started at:   ${new Date().toISOString()}`, 'term-output dim');

    setBadge('Running', 'running');
    document.getElementById('docker-terminal-title').textContent = `${containerId} — ${name}`;
    document.getElementById('docker-inspect-btn').disabled = false;
    document.getElementById('docker-stop-btn').disabled = false;
    document.getElementById('docker-pull-btn').disabled = true;

    // Show container table
    buildContainerTable(containerId, name, img, portMap);
    logCW(`[Docker] Container started: ${containerId} image=${img.tag} ports=${portMap}`);
    showToast(`✓ Container "${name}" running`, 'success');
  }

  function buildContainerTable(id, name, img, portMap) {
    const section = document.getElementById('container-list-section');
    const tbody = document.getElementById('container-table-body');
    section.style.display = 'block';
    tbody.innerHTML = `
      <tr>
        <td>${id}a1b2c3</td>
        <td>${img.tag}</td>
        <td style="color:var(--green)">● Up 0 minutes</td>
        <td>${portMap}</td>
        <td>${document.getElementById('docker-name').value || 'my-service'}</td>
      </tr>
    `;
  }

  async function inspect() {
    if (!containerId) return;
    const name = document.getElementById('docker-name').value || 'my-service';
    addLine('', '');
    addCmd(`docker inspect ${containerId}`);
    await sleep(400);
    addLine('[', 'term-output dim');
    addLine(`  "Id": "${containerId}a1b2c3d4e5f6abcdef1234567890abcdef1234",`, 'term-output');
    addLine(`  "Created": "${new Date().toISOString()}",`, 'term-output');
    addLine(`  "Status": { "Status": "running", "Running": true },`, 'term-output green');
    addLine(`  "NetworkSettings": { "IPAddress": "172.17.0.${Math.floor(Math.random()*200+2)}" },`, 'term-output');
    addLine(`  "Mounts": [], "RestartCount": 0`, 'term-output dim');
    addLine(']', 'term-output dim');
    showToast('Container inspected', 'success');
  }

  async function stop() {
    if (!containerId) return;
    const name = document.getElementById('docker-name').value || 'my-service';
    setBadge('Stopping…', 'starting');
    addLine('', '');
    addCmd(`docker stop ${containerId} && docker rm ${containerId}`);
    await sleep(400);
    addLine('⠹ Sending SIGTERM to container…', 'term-output yellow');
    await sleep(600);
    addLine('⠹ Waiting for graceful shutdown…', 'term-output yellow');
    await sleep(500);
    addLine(`${containerId}`, 'term-output');
    addLine(`${containerId}`, 'term-output');
    addLine(`✓ Container "${name}" stopped and removed.`, 'term-output green');

    containerId = null;
    setBadge('Idle', '');
    document.getElementById('docker-pull-btn').disabled = false;
    document.getElementById('docker-inspect-btn').disabled = true;
    document.getElementById('docker-stop-btn').disabled = true;
    document.getElementById('container-list-section').style.display = 'none';
    logCW(`[Docker] Container "${name}" stopped and removed.`);
    showToast('Container removed.', 'error');
  }

  return { pull, inspect, stop };
})();
