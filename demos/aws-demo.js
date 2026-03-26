/* ═══════════════════════════════════════════════════════
   aws-demo.js — AWS Services Simulation
   ═══════════════════════════════════════════════════════ */

const awsDemo = (() => {
  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
  function rndId(prefix, len=10) { return prefix + '-' + Math.random().toString(16).slice(2, 2+len); }

  function addToTerminal(termId, text, cls='') {
    const el = document.getElementById(termId);
    if (!el) return;
    el.style.display = 'block';
    const div = document.createElement('div');
    div.className = 'term-line' + (cls ? ' '+cls : '');
    div.innerHTML = text;
    el.appendChild(div);
    el.scrollTop = el.scrollHeight;
  }

  function setAscBadge(id, text, cls) {
    const b = document.getElementById(id);
    if (b) { b.textContent = text; b.className = 'asc-badge ' + cls; }
  }

  function markStep(cardId, stepIndex) {
    const card = document.getElementById(cardId);
    if (!card) return;
    const chips = card.querySelectorAll('.step-chip');
    chips.forEach((c, i) => {
      c.className = 'step-chip' + (i < stepIndex ? ' done' : i === stepIndex ? ' active' : '');
    });
  }

  // ── EC2 ──
  async function launchEC2() {
    const btn = document.getElementById('ec2-btn');
    btn.disabled = true;
    setAscBadge('ec2-badge', 'Launching…', 'running');

    const steps = [
      [0, `<span style="color:var(--accent-2)">$</span> <span style="color:#E0E7FF">aws ec2 run-instances --image-id ami-0c101f26f147fa7fd --instance-type t2.micro</span>`, ''],
      [0, '⠋ Locating AMI in us-east-1 catalog…', 'term-output yellow'],
      [1, '✓ AMI: ami-0c101f26f147fa7fd (Ubuntu 22.04 LTS)', 'term-output green'],
      [1, `✓ Instance type: t2.micro (1 vCPU / 1 GB RAM)`, 'term-output green'],
      [2, '⠹ Configuring VPC and subnet placement…', 'term-output yellow'],
      [2, `✓ VPC: vpc-${Math.random().toString(16).slice(2,10)} | Subnet: subnet-${Math.random().toString(16).slice(2,10)}`, 'term-output green'],
      [2, `✓ Security Group: SSH(22), HTTP(80), HTTPS(443)`, 'term-output green'],
      [3, '⠸ Reserving hardware and booting instance…', 'term-output yellow'],
      [3, `✓ Instance ID: ${rndId('i')}`, 'term-output green'],
      [3, `✓ Public IP:   54.${Math.floor(Math.random()*200+10)}.${Math.floor(Math.random()*200+10)}.${Math.floor(Math.random()*200+10)}`, 'term-output green'],
      [3, `✓ State: running ● Launch time: ${new Date().toISOString()}`, 'term-output green'],
    ];

    document.getElementById('ec2-terminal').innerHTML = '';
    for (const [step, text, cls] of steps) {
      markStep('aws-ec2', step);
      addToTerminal('ec2-terminal', text, cls);
      await sleep(300 + Math.random()*200);
    }
    setAscBadge('ec2-badge', 'Running', 'active');
    btn.textContent = 'Terminate Instance';
    btn.disabled = false;
    btn.onclick = terminateEC2;
    logCW('[EC2] New instance launched via AWS Console simulation');
    showToast('✓ EC2 instance launched', 'success');
  }

  async function terminateEC2() {
    const btn = document.getElementById('ec2-btn');
    btn.disabled = true;
    setAscBadge('ec2-badge', 'Terminating…', 'running');
    addToTerminal('ec2-terminal', `<span style="color:var(--accent-2)">$</span> <span style="color:#E0E7FF">aws ec2 terminate-instances --instance-ids i-0abc...</span>`, '');
    await sleep(400);
    addToTerminal('ec2-terminal', '⠹ Sending shutdown…', 'term-output yellow');
    await sleep(800);
    addToTerminal('ec2-terminal', '✓ Instance terminated.', 'term-output green');
    setAscBadge('ec2-badge', 'Idle', '');
    markStep('aws-ec2', 0);
    btn.textContent = 'Launch EC2 Instance';
    btn.disabled = false;
    btn.onclick = launchEC2;
    logCW('[EC2] Instance terminated.');
    showToast('EC2 instance terminated.', 'error');
  }

  // ── S3 ──
  async function uploadS3() {
    const btn = document.getElementById('s3-btn');
    btn.disabled = true;
    setAscBadge('s3-badge', 'Uploading…', 'running');

    const bucketName = `clouddeck-demo-${Math.random().toString(36).slice(2,10)}`;
    const files = [
      { name: 'index.html', size: '4.2 KB' },
      { name: 'app.js', size: '128.7 KB' },
      { name: 'style.css', size: '56.3 KB' },
      { name: 'logo.png', size: '18.9 KB' },
      { name: 'data.json', size: '88.1 KB' },
    ];

    document.getElementById('s3-terminal').innerHTML = '';
    markStep('aws-s3', 0);
    addToTerminal('s3-terminal', `<span style="color:var(--accent-2)">$</span> <span style="color:#E0E7FF">aws s3 mb s3://${bucketName} --region us-east-1</span>`, '');
    await sleep(300);
    addToTerminal('s3-terminal', `make_bucket: ${bucketName}`, 'term-output green');
    await sleep(200);

    markStep('aws-s3', 1);
    addToTerminal('s3-terminal', `<span style="color:var(--accent-2)">$</span> <span style="color:#E0E7FF">aws s3api put-bucket-acl --bucket ${bucketName} --acl public-read</span>`, '');
    await sleep(300);
    addToTerminal('s3-terminal', '✓ Bucket permissions configured (public-read)', 'term-output green');
    await sleep(200);

    markStep('aws-s3', 2);
    addToTerminal('s3-terminal', `<span style="color:var(--accent-2)">$</span> <span style="color:#E0E7FF">aws s3 sync ./dist s3://${bucketName}/</span>`, '');
    for (const f of files) {
      await sleep(300 + Math.random()*200);
      addToTerminal('s3-terminal', `upload: ./dist/${f.name} → s3://${bucketName}/${f.name}  (${f.size})`, 'term-output green');
    }

    markStep('aws-s3', 3);
    await sleep(300);
    addToTerminal('s3-terminal', `<span style="color:var(--accent-2)">$</span> <span style="color:#E0E7FF">aws cloudfront create-distribution --origin s3://${bucketName}</span>`, '');
    await sleep(400);
    addToTerminal('s3-terminal', `✓ CloudFront distribution: d${Math.random().toString(36).slice(2,16).toUpperCase()}.cloudfront.net`, 'term-output green');
    addToTerminal('s3-terminal', `✓ Bucket URL: https://${bucketName}.s3.amazonaws.com/index.html`, 'term-output cyan');

    setAscBadge('s3-badge', 'Active', 'active');
    btn.textContent = 'Simulate Again';
    btn.disabled = false;
    logCW(`[S3] ${files.length} objects uploaded to s3://${bucketName}`);
    showToast(`✓ ${files.length} files uploaded to S3`, 'success');
  }

  // ── Lambda ──
  async function invokeLambda() {
    const btn = document.getElementById('lambda-btn');
    btn.disabled = true;
    const runtime = document.getElementById('lambda-runtime').value;
    setAscBadge('lambda-badge', 'Invoking…', 'running');

    document.getElementById('lambda-terminal').innerHTML = '';
    const coldStart = document.getElementById('cold-start-meter');
    coldStart.style.display = 'flex';
    const csBar = document.getElementById('cs-bar');
    const csVal = document.getElementById('cs-val');

    addToTerminal('lambda-terminal', `<span style="color:var(--accent-2)">$</span> <span style="color:#E0E7FF">aws lambda invoke --function-name clouddeck-api --payload '{"path":"/demo","method":"GET"}' response.json</span>`, '');
    await sleep(300);
    addToTerminal('lambda-terminal', '⠹ Finding warm container…', 'term-output yellow');
    await sleep(200);
    addToTerminal('lambda-terminal', '❄ Cold start detected — provisioning new container…', 'term-output yellow');

    // Animate cold start
    let ms = 0;
    const total = 350 + Math.random() * 300;
    const interval = setInterval(() => {
      ms += 20;
      const pct = Math.min((ms / total) * 100, 100);
      csBar.style.width = pct + '%';
      csVal.textContent = Math.floor(ms) + ' ms';
      if (ms >= total) clearInterval(interval);
    }, 20);
    await sleep(total + 100);

    addToTerminal('lambda-terminal', `✓ Container initialized (${Math.floor(total)} ms cold start)`, 'term-output green');
    await sleep(200);
    addToTerminal('lambda-terminal', `⚡ Executing handler… (runtime: ${runtime})`, 'term-output yellow');
    await sleep(300);

    const execTime = (Math.random() * 30 + 5).toFixed(1);
    addToTerminal('lambda-terminal', `✓ Function returned HTTP 200 in ${execTime}ms`, 'term-output green');
    addToTerminal('lambda-terminal', `{`, 'term-output dim');
    addToTerminal('lambda-terminal', `  "StatusCode": 200,`, 'term-output');
    addToTerminal('lambda-terminal', `  "ExecutedVersion": "$LATEST",`, 'term-output');
    addToTerminal('lambda-terminal', `  "body": "{ message: 'Hello from CloudDeck lambda!' }",`, 'term-output green');
    addToTerminal('lambda-terminal', `  "BilledDuration": "${Math.ceil(execTime)} ms",`, 'term-output dim');
    addToTerminal('lambda-terminal', `  "MaxMemoryUsed": "${Math.floor(Math.random()*60+20)} MB"`, 'term-output dim');
    addToTerminal('lambda-terminal', `}`, 'term-output dim');

    setAscBadge('lambda-badge', 'Active', 'active');
    btn.textContent = 'Invoke Again';
    btn.disabled = false;
    logCW(`[Lambda] clouddeck-api invoked — 200 OK in ${execTime}ms (${runtime})`);
    showToast(`⚡ Lambda returned 200 in ${execTime}ms`, 'success');
  }

  // ── RDS ──
  async function createRDS() {
    const btn = document.getElementById('rds-btn');
    btn.disabled = true;
    setAscBadge('rds-badge', 'Creating…', 'running');

    const dbId = `clouddeck-db-${Math.random().toString(36).slice(2,8)}`;
    document.getElementById('rds-terminal').innerHTML = '';

    const lines = [
      [`<span style="color:var(--accent-2)">$</span> <span style="color:#E0E7FF">aws rds create-db-instance --db-instance-identifier ${dbId} --engine mysql --db-instance-class db.t3.micro --master-username admin</span>`, ''],
      ['⠹ Validating DB configuration…', 'term-output yellow'],
      ['✓ Engine: MySQL 8.0.35', 'term-output green'],
      ['✓ Instance class: db.t3.micro (2 vCPU / 1 GB RAM)', 'term-output green'],
      ['⠹ Allocating storage (20 GB gp2 SSD)…', 'term-output yellow'],
      ['✓ Storage provisioned with encryption (AES-256)', 'term-output green'],
      ['⠹ Placing instance in VPC subnet group…', 'term-output yellow'],
      ['✓ Multi-AZ: Standby instance in us-east-1b', 'term-output green'],
      ['⠹ Applying security group and parameter group…', 'term-output yellow'],
      ['✓ Automated backups enabled (7-day retention)', 'term-output green'],
      ['⠹ Starting database engine…', 'term-output yellow'],
      [`✓ Endpoint: ${dbId}.cg034hpkmmjt.us-east-1.rds.amazonaws.com:3306`, 'term-output cyan'],
      [`✓ Status: available ● Created: ${new Date().toISOString()}`, 'term-output green'],
    ];

    for (const [text, cls] of lines) {
      addToTerminal('rds-terminal', text, cls);
      await sleep(280 + Math.random()*180);
    }

    setAscBadge('rds-badge', 'Active', 'active');
    btn.textContent = 'Delete DB Instance';
    btn.disabled = false;
    btn.onclick = deleteRDS;
    logCW(`[RDS] DB instance "${dbId}" created: MySQL 8.0 db.t3.micro`);
    showToast('✓ RDS MySQL instance created', 'success');
  }

  async function deleteRDS() {
    const btn = document.getElementById('rds-btn');
    btn.disabled = true;
    addToTerminal('rds-terminal', `<span style="color:var(--accent-2)">$</span> <span style="color:#E0E7FF">aws rds delete-db-instance --skip-final-snapshot</span>`, '');
    await sleep(400);
    addToTerminal('rds-terminal', '⠹ Creating final snapshot…', 'term-output yellow');
    await sleep(600);
    addToTerminal('rds-terminal', '⠹ Terminating DB instance…', 'term-output yellow');
    await sleep(600);
    addToTerminal('rds-terminal', '✓ DB instance deleted.', 'term-output green');
    setAscBadge('rds-badge', 'Idle', '');
    btn.textContent = 'Create DB Instance';
    btn.disabled = false;
    btn.onclick = createRDS;
    logCW('[RDS] DB instance deleted.');
    showToast('RDS instance deleted.', 'error');
  }

  return { launchEC2, uploadS3, invokeLambda, createRDS };
})();
