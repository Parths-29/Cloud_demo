/* ═══════════════════════════════════════════════════════
   app.js — CloudDeck Main Application
   ═══════════════════════════════════════════════════════ */

// ─── Global Utilities ───
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function showToast(msg, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span> ${msg}`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(20px)'; toast.style.transition = '0.3s'; setTimeout(() => toast.remove(), 300); }, 3000);
}
window.showToast = showToast;

function clearTerminal(id) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = '';
}
window.clearTerminal = clearTerminal;

function copyTerminal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  navigator.clipboard.writeText(el.innerText).then(() => showToast('Terminal output copied', 'success'));
}
window.copyTerminal = copyTerminal;

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
window.scrollToSection = scrollToSection;

// CloudWatch log (shared)
let cwPaused = false;
function logCW(msg) {
  if (cwPaused) return;
  const el = document.getElementById('cw-log');
  if (!el) return;
  const ts = new Date().toISOString().replace('T', ' ').slice(0, 23);
  const div = document.createElement('div');
  div.className = 'term-line term-output';
  const color = msg.includes('[EC2]') ? 'var(--accent-1)' : msg.includes('[Docker]') ? 'var(--blue)' : msg.includes('[Lambda]') ? 'var(--green)' : msg.includes('[S3]') ? 'var(--purple)' : '#8892A4';
  div.innerHTML = `<span style="color:var(--text-dim)">${ts}</span>&nbsp;&nbsp;<span style="color:${color}">${msg}</span>`;
  el.appendChild(div);
  el.scrollTop = el.scrollHeight;
}
window.logCW = logCW;

function toggleCWLog() {
  cwPaused = !cwPaused;
  document.getElementById('cw-pause-btn').textContent = cwPaused ? '▶ Resume' : '⏸ Pause';
}
window.toggleCWLog = toggleCWLog;

// ─── Navbar scroll effect ───
window.addEventListener('scroll', () => {
  document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 20);
});

// ─── Tab Switching ───
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
  });
});

// ─── Animated Counter (Hero Stats) ───
function animateCounter(el) {
  const target = +el.dataset.count;
  let current = 0;
  const step = target / 40;
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = Math.floor(current);
    if (current >= target) clearInterval(timer);
  }, 30);
}
const counterObserver = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { animateCounter(e.target); counterObserver.unobserve(e.target); } });
}, { threshold: 0.5 });
document.querySelectorAll('.stat-num[data-count]').forEach(el => counterObserver.observe(el));

// ─── Architecture node hover effect ───
document.querySelectorAll('.arch-node').forEach(node => {
  node.addEventListener('mouseenter', () => {
    node.style.boxShadow = '0 0 20px rgba(108,99,255,0.3)';
  });
  node.addEventListener('mouseleave', () => {
    node.style.boxShadow = '';
  });
});

// ─── GUIDE ───
const guideSteps = [
  {
    eyebrow: 'Step 01',
    title: 'Create AWS Account & Setup IAM',
    desc: 'Start with the AWS Free Tier — it gives 750 hours/month of EC2 t2.micro for 12 months. Enable MFA on root, create an IAM admin user, set up billing alerts at $5 and $10 thresholds.',
    code: `<span class="code-comment"># Install AWS CLI</span>
<span class="code-cmd">curl</span> <span class="code-flag">"https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip"</span> <span class="code-flag">-o</span> awscliv2.zip
<span class="code-cmd">unzip</span> awscliv2.zip && <span class="code-cmd">sudo</span> ./aws/install

<span class="code-comment"># Configure credentials</span>
<span class="code-cmd">aws configure</span>
<span class="code-comment"># AWS Access Key ID:     [YOUR_ACCESS_KEY]</span>
<span class="code-comment"># AWS Secret Access Key: [YOUR_SECRET_KEY]</span>
<span class="code-comment"># Default region:        ap-south-1</span>

<span class="code-comment"># Create IAM user with programmatic access</span>
<span class="code-cmd">aws iam create-user</span> <span class="code-flag">--user-name</span> <span class="code-string">cloud-admin</span>
<span class="code-cmd">aws iam attach-user-policy</span> <span class="code-flag">--user-name</span> <span class="code-string">cloud-admin</span> <span class="code-flag">--policy-arn</span> arn:aws:iam::aws:policy/AdministratorAccess`,
    tips: [
      { icon: '💡', text: 'Enable MFA on your root account immediately for security.' },
      { icon: '💰', text: 'Set a CloudWatch billing alarm at $5 to avoid surprise charges.' },
      { icon: '🔑', text: 'Never commit AWS credentials to version control. Use environment variables.' },
    ]
  },
  {
    eyebrow: 'Step 02',
    title: 'Configure VPC & Networking',
    desc: 'A Virtual Private Cloud (VPC) is your isolated network in AWS. Create public and private subnets, configure NAT Gateway for outbound traffic, and set up Security Groups as virtual firewalls.',
    code: `<span class="code-comment"># Create VPC</span>
<span class="code-cmd">aws ec2 create-vpc</span> <span class="code-flag">--cidr-block</span> <span class="code-string">10.0.0.0/16</span> <span class="code-flag">--tag-specifications</span> <span class="code-string">'ResourceType=vpc,Tags=[{Key=Name,Value=clouddeck-vpc}]'</span>

<span class="code-comment"># Create public subnet</span>
<span class="code-cmd">aws ec2 create-subnet</span> <span class="code-flag">--vpc-id</span> vpc-123 <span class="code-flag">--cidr-block</span> <span class="code-string">10.0.1.0/24</span> <span class="code-flag">--availability-zone</span> ap-south-1a

<span class="code-comment"># Create Internet Gateway and attach</span>
<span class="code-cmd">aws ec2 create-internet-gateway</span>
<span class="code-cmd">aws ec2 attach-internet-gateway</span> <span class="code-flag">--vpc-id</span> vpc-123 <span class="code-flag">--internet-gateway-id</span> igw-456

<span class="code-comment"># Create Security Group (allow SSH + HTTP)</span>
<span class="code-cmd">aws ec2 create-security-group</span> <span class="code-flag">--group-name</span> <span class="code-string">web-sg</span> <span class="code-flag">--description</span> <span class="code-string">"Web server SG"</span>
<span class="code-cmd">aws ec2 authorize-security-group-ingress</span> <span class="code-flag">--group-id</span> sg-abc <span class="code-flag">--protocol</span> tcp <span class="code-flag">--port</span> 22 <span class="code-flag">--cidr</span> <span class="code-string">0.0.0.0/0</span>
<span class="code-cmd">aws ec2 authorize-security-group-ingress</span> <span class="code-flag">--group-id</span> sg-abc <span class="code-flag">--protocol</span> tcp <span class="code-flag">--port</span> 80 <span class="code-flag">--cidr</span> <span class="code-string">0.0.0.0/0</span>`,
    tips: [
      { icon: '🔒', text: 'Use private subnets for databases — never expose RDS to the public internet.' },
      { icon: '🌐', text: 'NAT Gateway lets private subnet instances access the internet without inbound exposure.' },
      { icon: '📋', text: 'Use CIDR /24 for subnets to get 256 IP addresses per subnet.' },
    ]
  },
  {
    eyebrow: 'Step 03',
    title: 'Launch EC2 & Install Docker',
    desc: 'Launch a t2.micro EC2 instance (Free Tier), connect via SSH, and install Docker Engine for container orchestration. This is the foundation of your cloud compute layer.',
    code: `<span class="code-comment"># Launch EC2 instance</span>
<span class="code-cmd">aws ec2 run-instances</span> <span class="code-flag">--image-id</span> ami-0c101f26f147fa7fd <span class="code-flag">--instance-type</span> t2.micro <span class="code-flag">--key-name</span> <span class="code-string">my-key-pair</span> <span class="code-flag">--security-group-ids</span> sg-abc <span class="code-flag">--subnet-id</span> subnet-123

<span class="code-comment"># Connect via SSH</span>
<span class="code-cmd">ssh</span> <span class="code-flag">-i</span> my-key-pair.pem ubuntu@<span class="code-string">&lt;PUBLIC_IP&gt;</span>

<span class="code-comment"># Install Docker Engine (Ubuntu)</span>
<span class="code-cmd">sudo apt-get update</span>
<span class="code-cmd">sudo apt-get install</span> <span class="code-flag">-y</span> docker.io docker-compose-plugin
<span class="code-cmd">sudo systemctl enable</span> docker && <span class="code-cmd">sudo systemctl start</span> docker
<span class="code-cmd">sudo usermod</span> <span class="code-flag">-aG</span> docker ubuntu

<span class="code-comment"># Verify installation</span>
<span class="code-cmd">docker info</span>
<span class="code-comment"># Server Version: 24.0.7</span>`,
    tips: [
      { icon: '🔑', text: 'Use chmod 400 on your .pem key file before SSH to avoid "permission denied" errors.' },
      { icon: '🐳', text: 'Add your user to the docker group so you don\'t need sudo for docker commands.' },
      { icon: '⚡', text: 'Use t2.micro for Free Tier. Upgrade to t3.medium for production workloads.' },
    ]
  },
  {
    eyebrow: 'Step 04',
    title: 'Build & Push Docker Image to ECR',
    desc: 'Write a Dockerfile for your application, build the image, create an ECR (Elastic Container Registry) repository, and push the image for use in ECS or EKS deployments.',
    code: `<span class="code-comment"># Sample Dockerfile (Node.js app)</span>
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN <span class="code-cmd">npm install</span> <span class="code-flag">--production</span>
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]

<span class="code-comment"># Build the image</span>
<span class="code-cmd">docker build</span> <span class="code-flag">-t</span> <span class="code-string">clouddeck-api:latest</span> .

<span class="code-comment"># Create ECR repository</span>
<span class="code-cmd">aws ecr create-repository</span> <span class="code-flag">--repository-name</span> <span class="code-string">clouddeck-api</span> <span class="code-flag">--region</span> ap-south-1

<span class="code-comment"># Authenticate Docker to ECR</span>
<span class="code-cmd">aws ecr get-login-password</span> <span class="code-flag">--region</span> ap-south-1 | <span class="code-cmd">docker login</span> <span class="code-flag">--username</span> AWS <span class="code-flag">--password-stdin</span> <span class="code-string">123456789.dkr.ecr.ap-south-1.amazonaws.com</span>

<span class="code-comment"># Tag and push</span>
<span class="code-cmd">docker tag</span> clouddeck-api:latest <span class="code-string">123456789.dkr.ecr.ap-south-1.amazonaws.com/clouddeck-api:latest</span>
<span class="code-cmd">docker push</span> <span class="code-string">123456789.dkr.ecr.ap-south-1.amazonaws.com/clouddeck-api:latest</span>`,
    tips: [
      { icon: '📦', text: 'Use multi-stage builds to keep your final image small and production-ready.' },
      { icon: '🔒', text: 'Enable ECR image scanning to detect vulnerabilities on push.' },
      { icon: '🏷️', text: 'Tag images with git commit SHA for traceability: myapp:git-abc1234.' },
    ]
  },
  {
    eyebrow: 'Step 05',
    title: 'Deploy to ECS + Setup RDS Database',
    desc: 'Create an ECS cluster, define a task definition with your ECR image, create a service for auto-recovery, and provision an RDS MySQL instance in the private subnet.',
    code: `<span class="code-comment"># Create ECS cluster</span>
<span class="code-cmd">aws ecs create-cluster</span> <span class="code-flag">--cluster-name</span> <span class="code-string">clouddeck-cluster</span>

<span class="code-comment"># Register task definition (task.json)</span>
<span class="code-cmd">aws ecs register-task-definition</span> <span class="code-flag">--cli-input-json</span> file://task.json

<span class="code-comment"># Create ECS service</span>
<span class="code-cmd">aws ecs create-service</span> <span class="code-flag">--cluster</span> clouddeck-cluster <span class="code-flag">--service-name</span> <span class="code-string">api-service</span> <span class="code-flag">--task-definition</span> clouddeck-api:1 <span class="code-flag">--desired-count</span> 2

<span class="code-comment"># Create RDS MySQL database</span>
<span class="code-cmd">aws rds create-db-instance</span> <span class="code-flag">--db-instance-identifier</span> <span class="code-string">clouddeck-db</span> <span class="code-flag">--db-instance-class</span> db.t3.micro <span class="code-flag">--engine</span> mysql <span class="code-flag">--engine-version</span> 8.0 <span class="code-flag">--allocated-storage</span> 20 <span class="code-flag">--master-username</span> admin <span class="code-flag">--master-user-password</span> <span class="code-string">SecurePass123!</span> <span class="code-flag">--multi-az</span> <span class="code-flag">--no-publicly-accessible</span>`,
    tips: [
      { icon: '⚡', text: 'Use Fargate launch type to avoid managing EC2 instances for ECS.' },
      { icon: '🗄️', text: 'Enable Multi-AZ for RDS — automatic failover in case of AZ failure.' },
      { icon: '🔗', text: 'Use Secrets Manager or Parameter Store for DB credentials — never hardcode them.' },
    ]
  },
  {
    eyebrow: 'Step 06',
    title: 'Add Load Balancer & Custom Domain',
    desc: 'Create an Application Load Balancer (ALB) to distribute traffic across ECS tasks, configure Route 53 for DNS, and provision an SSL certificate via ACM for HTTPS.',
    code: `<span class="code-comment"># Create Application Load Balancer</span>
<span class="code-cmd">aws elbv2 create-load-balancer</span> <span class="code-flag">--name</span> <span class="code-string">clouddeck-alb</span> <span class="code-flag">--subnets</span> subnet-pub1 subnet-pub2 <span class="code-flag">--security-groups</span> sg-alb

<span class="code-comment"># Create target group</span>
<span class="code-cmd">aws elbv2 create-target-group</span> <span class="code-flag">--name</span> <span class="code-string">api-targets</span> <span class="code-flag">--protocol</span> HTTP <span class="code-flag">--port</span> 3000 <span class="code-flag">--vpc-id</span> vpc-123 <span class="code-flag">--target-type</span> ip

<span class="code-comment"># Request SSL certificate via ACM</span>
<span class="code-cmd">aws acm request-certificate</span> <span class="code-flag">--domain-name</span> <span class="code-string">api.yourdomain.com</span> <span class="code-flag">--validation-method</span> DNS

<span class="code-comment"># Create HTTPS listener</span>
<span class="code-cmd">aws elbv2 create-listener</span> <span class="code-flag">--load-balancer-arn</span> arn:aws:elasticloadbalancing:... <span class="code-flag">--protocol</span> HTTPS <span class="code-flag">--port</span> 443 <span class="code-flag">--certificates</span> CertificateArn=arn:aws:acm:...

<span class="code-comment"># Create Route 53 A record (alias to ALB)</span>
<span class="code-cmd">aws route53 change-resource-record-sets</span> <span class="code-flag">--hosted-zone-id</span> Z123 <span class="code-flag">--change-batch</span> file://dns.json`,
    tips: [
      { icon: '🔒', text: 'SSL certificates from ACM are free and auto-renew. Always use HTTPS in production.' },
      { icon: '⚖️', text: 'ALB supports path-based routing — send /api/* to backend, /* to frontend.' },
      { icon: '🌍', text: 'Use Route 53 latency-based routing to direct users to the closest region.' },
    ]
  },
  {
    eyebrow: 'Step 07',
    title: 'Monitor with CloudWatch Dashboards',
    desc: 'Set up CloudWatch dashboards to visualize EC2, ECS, RDS, and Lambda metrics. Configure alarms for CPU, memory, error rates, and latency. Enable CloudWatch Logs for centralized logging.',
    code: `<span class="code-comment"># Create CloudWatch alarm for high CPU</span>
<span class="code-cmd">aws cloudwatch put-metric-alarm</span> <span class="code-flag">--alarm-name</span> <span class="code-string">HighCPU</span> <span class="code-flag">--metric-name</span> CPUUtilization <span class="code-flag">--namespace</span> AWS/EC2 <span class="code-flag">--statistic</span> Average <span class="code-flag">--period</span> 300 <span class="code-flag">--threshold</span> 80 <span class="code-flag">--comparison-operator</span> GreaterThanThreshold <span class="code-flag">--evaluation-periods</span> 2 <span class="code-flag">--alarm-actions</span> arn:aws:sns:...

<span class="code-comment"># Create log group</span>
<span class="code-cmd">aws logs create-log-group</span> <span class="code-flag">--log-group-name</span> <span class="code-string">/aws/ecs/clouddeck-api</span>

<span class="code-comment"># Create SNS topic for alerts</span>
<span class="code-cmd">aws sns create-topic</span> <span class="code-flag">--name</span> <span class="code-string">CloudAlerts</span>
<span class="code-cmd">aws sns subscribe</span> <span class="code-flag">--topic-arn</span> arn:aws:sns:... <span class="code-flag">--protocol</span> email <span class="code-flag">--notification-endpoint</span> <span class="code-string">you@yourdomain.com</span>

<span class="code-comment"># Create CloudWatch dashboard</span>
<span class="code-cmd">aws cloudwatch put-dashboard</span> <span class="code-flag">--dashboard-name</span> <span class="code-string">CloudDeck-Overview</span> <span class="code-flag">--dashboard-body</span> file://dashboard.json`,
    tips: [
      { icon: '📊', text: 'Use composite alarms to avoid alert fatigue — fire only when multiple metrics spike together.' },
      { icon: '📬', text: 'SNS + SES lets you email/SMS the team when critical alarms trigger.' },
      { icon: '💡', text: 'Enable Container Insights for ECS to get container-level CPU and memory metrics.' },
    ]
  }
];

let currentGuideStep = 0;

function renderGuide(step) {
  const g = guideSteps[step];
  const panel = document.getElementById('guide-content-panel');
  panel.innerHTML = `
    <div class="gcp-eyebrow">${g.eyebrow} of 07</div>
    <h3 class="gcp-title">${g.title}</h3>
    <p class="gcp-desc">${g.desc}</p>
    <div class="gcp-code-block"><code>${g.code}</code></div>
    <div class="gcp-tips">${g.tips.map(t => `<div class="gcp-tip"><span class="tip-icon">${t.icon}</span><span>${t.text}</span></div>`).join('')}</div>
  `;
  // Update nav items
  document.querySelectorAll('.guide-step-item').forEach((el, i) => {
    el.classList.toggle('active', i === step);
  });
  // Progress bar
  const pct = ((step + 1) / guideSteps.length) * 100;
  document.getElementById('guide-progress-fill').style.width = pct + '%';
  document.getElementById('guide-step-counter').textContent = `Step ${step + 1} / ${guideSteps.length}`;
  document.getElementById('guide-prev').disabled = step === 0;
  document.getElementById('guide-next').disabled = step === guideSteps.length - 1;
}

function guideNext() {
  if (currentGuideStep < guideSteps.length - 1) { currentGuideStep++; renderGuide(currentGuideStep); }
}
function guidePrev() {
  if (currentGuideStep > 0) { currentGuideStep--; renderGuide(currentGuideStep); }
}
function guideGoTo(step) { currentGuideStep = step; renderGuide(step); }
window.guideNext = guideNext;
window.guidePrev = guidePrev;
window.guideGoTo = guideGoTo;

// Initial render
renderGuide(0);

// ─── Metrics Sparklines ───
const sparkColors = {
  'spark-cpu': '#6C63FF',
  'spark-mem': '#00D8B4',
  'spark-net': '#3B9EFF',
  'spark-lmb': '#F5A623',
};
const sparkData = {
  'spark-cpu': Array.from({length:20}, () => 20 + Math.random()*40),
  'spark-mem': Array.from({length:20}, () => 30 + Math.random()*35),
  'spark-net': Array.from({length:20}, () => 10 + Math.random()*60),
  'spark-lmb': Array.from({length:20}, () => Math.random()*80),
};
const sparkTargets = {
  'spark-cpu': { valId: 'mc-cpu-val', trendId: 'mc-cpu-trend', unit: '%', base: 20, range: 40 },
  'spark-mem': { valId: 'mc-mem-val', trendId: 'mc-mem-trend', unit: ' GB', base: 0.3, range: 0.7, mult: 1 },
  'spark-net': { valId: 'mc-net-val', trendId: 'mc-net-trend', unit: ' MB/s', base: 10, range: 60 },
  'spark-lmb': { valId: 'mc-lmb-val', trendId: 'mc-lmb-trend', unit: '/min', base: 0, range: 80 },
};

function drawSparkline(canvasId, data, color) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;

  ctx.clearRect(0, 0, w, h);

  // Gradient fill
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, color + '40');
  grad.addColorStop(1, color + '00');

  ctx.beginPath();
  data.forEach((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 6) - 3;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Fill under
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
}

function updateMetrics() {
  Object.keys(sparkData).forEach(id => {
    const data = sparkData[id];
    const t = sparkTargets[id];
    const newVal = t.base + Math.random() * t.range;
    data.shift();
    data.push(newVal);
    drawSparkline(id, data, sparkColors[id]);

    const valEl = document.getElementById(t.valId);
    if (valEl) {
      if (id === 'spark-mem') {
        valEl.textContent = (0.3 + newVal / 100 * 0.7).toFixed(2) + ' GB';
      } else if (id === 'spark-lmb') {
        valEl.textContent = Math.floor(newVal) + '/min';
      } else {
        valEl.textContent = newVal.toFixed(1) + t.unit;
      }
    }
  });
}

// Draw initial sparklines
Object.keys(sparkData).forEach(id => drawSparkline(id, sparkData[id], sparkColors[id]));
Object.keys(sparkTargets).forEach(id => {
  const t = sparkTargets[id];
  const el = document.getElementById(t.valId);
  if (el) el.textContent = id === 'spark-mem' ? '0.48 GB' : id === 'spark-lmb' ? '24/min' : (t.base + t.range / 2).toFixed(1) + t.unit;
});
setInterval(updateMetrics, 2500);

// ─── Auto background CW log ───
const cwMessages = [
  () => `[EC2] CPU utilization: ${(20+Math.random()*40).toFixed(1)}% — Instance i-0abc1234`,
  () => `[ALB] Request: GET /api/users → 200 OK (${(20+Math.random()*80).toFixed(0)}ms)`,
  () => `[Lambda] clouddeck-api invoked — Duration: ${(5+Math.random()*30).toFixed(1)}ms`,
  () => `[RDS] Active connections: ${Math.floor(Math.random()*50+5)} | Read IOPS: ${Math.floor(Math.random()*200)}`,
  () => `[S3] PUT clouddeck-bucket/uploads/${Math.random().toString(36).slice(2,10)}.json — 200`,
  () => `[EC2] Network In: ${(Math.random()*10).toFixed(2)} MB/s | Network Out: ${(Math.random()*5).toFixed(2)} MB/s`,
  () => `[ECS] Service clouddeck-api: Running tasks: 2/2 ● Healthy`,
  () => `[CloudFront] Cache hit ratio: ${(70+Math.random()*28).toFixed(1)}% | Requests: ${Math.floor(100+Math.random()*400)}/min`,
];
let cwIdx = 0;
setInterval(() => {
  if (!cwPaused) {
    logCW(cwMessages[cwIdx % cwMessages.length]());
    cwIdx++;
  }
}, 3500);

// ─── Launch All Services ───
document.getElementById('btn-launch-all')?.addEventListener('click', async () => {
  showToast('🚀 Launching all services…', 'success');
  scrollToSection('services');
  await sleep(600);
  // Activate VM tab and launch
  document.querySelectorAll('.tab-btn')[0].click();
  await sleep(200);
  vmDemo.launch();
});

// ─── Docs button ───
document.getElementById('btn-docs')?.addEventListener('click', () => {
  scrollToSection('guide');
});

// ─── S3 upload area click-through ───
document.getElementById('s3-upload-area')?.addEventListener('click', () => {
  document.getElementById('s3-file-input').click();
});

// ─── Hamburger menu (mobile) ───
document.getElementById('hamburger')?.addEventListener('click', () => {
  const links = document.querySelector('.nav-links');
  const actions = document.querySelector('.nav-actions');
  if (links) links.style.display = links.style.display === 'flex' ? 'none' : 'flex';
  if (actions) actions.style.display = actions.style.display === 'flex' ? 'none' : 'flex';
});

// ─── Intersection observer for scroll animations ───
const fadeObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.style.opacity = '1';
      e.target.style.transform = 'translateY(0)';
      fadeObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.aws-service-card, .metric-card, .arch-layer').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
  fadeObserver.observe(el);
});

console.log('%c CloudDeck Demo Platform ', 'background: linear-gradient(135deg,#6C63FF,#00D8B4); color:#fff; font-size:16px; font-weight:800; padding:8px 16px; border-radius:8px;');
console.log('%c All systems operational. Ready for demo.', 'color:#00D8B4; font-size:13px;');

/* ════════════════════════════════════════════════════════
   AUTH MODAL LOGIC
   ════════════════════════════════════════════════════════ */
function openAuthModal(mode = 'login') {
  const modal = document.getElementById('auth-modal');
  if(modal) {
    modal.classList.add('open');
    switchAuthMode(mode);
  }
}
window.openAuthModal = openAuthModal;

function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  if(modal) modal.classList.remove('open');
}
window.closeAuthModal = closeAuthModal;

function switchAuthMode(mode) {
  const loginForm = document.getElementById('form-login');
  const signupForm = document.getElementById('form-signup');
  if (mode === 'login') {
    loginForm.style.display = 'flex';
    signupForm.style.display = 'none';
  } else {
    loginForm.style.display = 'none';
    signupForm.style.display = 'flex';
  }
}
window.switchAuthMode = switchAuthMode;

async function authDemo(mode, form) {
  const btn = form ? form.querySelector('button[type="submit"]') : document.querySelector('#auth-modal button[type="submit"]');
  if(!btn) return;
  
  // Get inputs
  let email, password, name = 'Cloud User';
  if (mode === 'login') {
    email = document.getElementById('login-email').value;
    password = document.getElementById('login-pass').value;
  } else {
    name = document.getElementById('signup-name').value;
    email = document.getElementById('signup-email').value;
    password = document.getElementById('signup-pass').value;
  }

  const originalText = btn.innerText;
  btn.innerText = "Processing...";
  btn.disabled = true;

  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, email, password, name })
    });
    
    const data = await res.json();
    
    if (res.ok) {
      showToast(mode === 'login' ? 'Successfully signed in' : 'Account created successfully!', 'success');
      localStorage.setItem('__clouddeck_uid', data.user.id);
      closeAuthModal();
      
      // Update nav immediately and redirect to dashboard
      updateNavForUser();
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1000);
    } else {
      showToast(data.message || 'Authentication failed', 'error');
    }
  } catch (err) {
    console.error(err);
    showToast('Failed to connect to authentication server', 'error');
  } finally {
    btn.innerText = originalText;
    btn.disabled = false;
  }
}
window.authDemo = authDemo;

async function purchasePlan(planId, planName, price) {
  const userId = localStorage.getItem('__clouddeck_uid');
  if (!userId) {
    showToast('Please sign in to deploy a server', 'error');
    openAuthModal('login');
    return;
  }

  showToast(`Deploying ${planName} Database/VM Instance...`, 'info');
  
  try {
    const res = await fetch('/api/buy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, planId, planName, price })
    });
    
    if (res.ok) {
      showToast('Instance deployed successfully! Redirecting to Console...', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1500);
    } else {
      const data = await res.json();
      showToast(data.message || 'Failed to deploy instance', 'error');
    }
  } catch (err) {
    console.error(err);
    showToast('Connection to deployment server failed', 'error');
  }
}
window.purchasePlan = purchasePlan;

function updateNavForUser() {
  const userId = localStorage.getItem('__clouddeck_uid');
  const actionContainer = document.querySelector('.nav-actions');
  if (userId && actionContainer) {
    actionContainer.innerHTML = `
      <button class="btn-ghost" onclick="window.location.href='dashboard.html'">Go to Console</button>
      <button class="btn-primary" onclick="window.location.href='dashboard.html'">Dashboard ➔</button>
    `;
  }
}

// Run on load
document.addEventListener('DOMContentLoaded', updateNavForUser);


/* ════════════════════════════════════════════════════════
   CHATBOT LOGIC
   ════════════════════════════════════════════════════════ */
let chatOpen = false;

function toggleChat() {
  const win = document.getElementById('chat-window');
  const toggleBtn = document.getElementById('chat-toggle-btn');
  const chatIcon = toggleBtn.querySelector('.chat-icon');
  const closeIcon = toggleBtn.querySelector('.close-icon');

  chatOpen = !chatOpen;
  if (chatOpen) {
    win.style.display = 'flex';
    chatIcon.style.display = 'none';
    closeIcon.style.display = 'block';
    setTimeout(() => document.getElementById('chat-input')?.focus(), 100);
  } else {
    win.style.display = 'none';
    chatIcon.style.display = 'block';
    closeIcon.style.display = 'none';
  }
}
window.toggleChat = toggleChat;

function handleChatKeyPress(e) {
  if (e.key === 'Enter') {
    sendChatMessage();
  }
}
window.handleChatKeyPress = handleChatKeyPress;

function sendChatMessage() {
  const input = document.getElementById('chat-input');
  if(!input) return;
  const text = input.value.trim();
  if (!text) return;

  const container = document.getElementById('chat-messages');
  
  // User Msg
  const userMsg = document.createElement('div');
  userMsg.className = 'chat-msg user-msg';
  userMsg.innerHTML = `<div class="msg-bubble">${escapeHtml(text)}</div>`;
  container.appendChild(userMsg);
  
  input.value = '';
  container.scrollTop = container.scrollHeight;

  // Bot Thinking
  const botMsg = document.createElement('div');
  botMsg.className = 'chat-msg bot-msg';
  botMsg.innerHTML = `<div class="msg-bubble typing" style="font-style: italic; color: var(--text-dim);">Thinking...</div>`;
  container.appendChild(botMsg);
  container.scrollTop = container.scrollHeight;

  // Bot Reply
  setTimeout(() => {
    const responses = [
      "That's a great question about our cloud architecture. You can check the step guide above for more details.",
      "Our VM plans start at just $5/mo. Perfect for side projects!",
      "Docker containers on CloudDeck have an average cold start of <200ms.",
      "We integrate seamlessly with AWS APIs so you don't have to rewrite your IaC scripts.",
      "I'm a demo bot, but I think you're going to love deploying here!"
    ];
    const reply = responses[Math.floor(Math.random() * responses.length)];
    botMsg.innerHTML = `<div class="msg-bubble">${reply}</div>`;
    container.scrollTop = container.scrollHeight;
  }, 1200);
}
window.sendChatMessage = sendChatMessage;

function escapeHtml(unsafe) {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
