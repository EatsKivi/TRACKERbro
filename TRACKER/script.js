// === CONFIGURATION ===
const tasksList = ['Study', 'Coding', 'Workout', 'Meditation', 'Revision'];
const moodsList = ['😞','😐','🙂','😄'];
const today = new Date().toISOString().slice(0,10); // 'YYYY-MM-DD'

const tasksDiv = document.getElementById('tasks');
const moodsDiv = document.getElementById('moods');
const saveBtn = document.getElementById('save');
const summaryDiv = document.getElementById('summary');
const taskProgressDiv = document.getElementById('taskProgress');
const moodTrendDiv = document.getElementById('moodTrend');

let selectedMood = null;

// === HELPER FUNCTIONS ===
function renderTasks(disabled=false, doneTasks=[]){
  tasksDiv.innerHTML = '';
  tasksList.forEach(task => {
    const label = document.createElement('label');
    label.innerHTML = `<input type="checkbox" data-task="${task}" ${disabled ? 'disabled':''} ${doneTasks.includes(task)?'checked':''}> ${task}`;
    tasksDiv.appendChild(label);
  });
}

function enableMoodButtons(){
  [...moodsDiv.children].forEach(b=>b.disabled=false);
}

function disableMoodButtons(){
  [...moodsDiv.children].forEach(b=>b.disabled=true);
}

function isTodayLocked(){
  const storedData = localStorage.getItem('day:'+today);
  if(!storedData) return false;
  const dayData = JSON.parse(storedData);
  const storedDate = new Date(dayData.date);
  const currentDate = new Date(today);
  return storedDate < currentDate; // lock if day has passed
}

function lockTodayUI(dayData){
  renderTasks(true, dayData.done);
  disableMoodButtons();
  saveBtn.disabled = true;
  saveBtn.textContent = 'Submitted (Locked)';
  summaryDiv.innerHTML = `
    <h4>Today's Summary</h4>
    <p>Mood: <span style="font-size:1.5rem">${dayData.mood || '—'}</span></p>
    <p>Completed: ${dayData.done.join(', ') || 'Nothing'}</p>
  `;
}

// === MOOD SELECTION ===
moodsDiv.onclick = e => {
  if(!e.target.dataset.mood) return;
  if(isTodayLocked()) return;
  selectedMood = e.target.dataset.mood;
  [...moodsDiv.children].forEach(b=>b.classList.remove('active'));
  e.target.classList.add('active');
}

// === SAVE TODAY ===
saveBtn.onclick = () => {
  const doneTasks = [];
  document.querySelectorAll('[data-task]').forEach(c=>{
    if(c.checked) doneTasks.push(c.dataset.task);
  });
  const data = { date: today, mood: selectedMood, done: doneTasks };
  localStorage.setItem('day:'+today, JSON.stringify(data));
  renderDashboard();
  renderTodayUI();
}

// === RENDER TODAY UI ===
function renderTodayUI(){
  const storedData = localStorage.getItem('day:'+today);
  if(storedData){
    const dayData = JSON.parse(storedData);
    if(isTodayLocked()){
      lockTodayUI(dayData);
    } else {
      renderTasks(false, dayData.done);
      enableMoodButtons();
      if(dayData.mood) {
        selectedMood = dayData.mood;
        [...moodsDiv.children].forEach(b=>{
          b.classList.toggle('active', b.dataset.mood===selectedMood);
        });
      }
    }
  } else {
    renderTasks(false);
    enableMoodButtons();
  }
}

// === DASHBOARD LOGIC ===
function renderDashboard(){
  const allKeys = Object.keys(localStorage).filter(k=>k.startsWith('day:'));
  if(allKeys.length===0) return;

  const taskCounts = {};
  tasksList.forEach(t=>taskCounts[t]=0);

  const moodNumbers = { '😞':1,'😐':2,'🙂':3,'😄':4 };
  let moodSum=0;
  const moodsTimeline=[];
  const dates=[];

  const taskDataset = {};
  tasksList.forEach(t=>taskDataset[t]=[]);

  allKeys.sort().forEach(k=>{
    const dayData = JSON.parse(localStorage.getItem(k));
    dates.push(dayData.date);
    tasksList.forEach(t=>{
      const done = dayData.done.includes(t) ? 1 : 0;
      taskDataset[t].push(done*100);
      if(done) taskCounts[t] +=1;
    });
    if(dayData.mood){ 
      moodsTimeline.push(moodNumbers[dayData.mood]); 
      moodSum += moodNumbers[dayData.mood];
    }
  });

  const totalDays = allKeys.length;

  // Render task progress bars
  taskProgressDiv.innerHTML='';
  tasksList.forEach(t=>{
    const pct = Math.round((taskCounts[t]/totalDays)*100);
    const container = document.createElement('div');
    container.innerHTML = `<span>${t} ${pct}%</span>
    <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>`;
    taskProgressDiv.appendChild(container);
  });

  // Average mood
  const avgMoodValue = Math.round(moodSum/totalDays);
  const moodMap = {1:'😞',2:'😐',3:'🙂',4:'😄'};
  const avgMood = moodMap[avgMoodValue] || '—';

  moodTrendDiv.innerHTML = `<p>Average Mood: <span style="font-size:1.5rem">${avgMood}</span></p>
    <p>Mood Timeline: ${moodsTimeline.map(m=>Object.keys(moodNumbers).find(key=>moodNumbers[key]===m)).join(' ')}</p>`;

  // === LINE CHARTS ===
  renderTaskChart(dates, taskDataset);
  renderMoodChart(dates, moodsTimeline);
}

// === CHARTS ===
let taskChartInstance = null;
function renderTaskChart(labels, datasets){
  const ctx = document.getElementById('taskChart').getContext('2d');
  const data = {
    labels: labels,
    datasets: Object.keys(datasets).map((task,i)=>({
      label: task,
      data: datasets[task],
      borderColor: `hsl(${i*60}, 70%, 50%)`,
      backgroundColor: 'transparent',
      tension: 0.2
    }))
  };
  if(taskChartInstance) taskChartInstance.destroy();
  taskChartInstance = new Chart(ctx, { type:'line', data:data, options:{ responsive:true, scales:{y:{min:0,max:100}}}});
}

let moodChartInstance = null;
function renderMoodChart(labels, dataPoints){
  const ctx = document.getElementById('moodChart').getContext('2d');
  const data = { labels: labels, datasets:[{
    label:'Mood Score',
    data:dataPoints,
    borderColor:'orange',
    backgroundColor:'transparent',
    tension:0.3
  }]};
  if(moodChartInstance) moodChartInstance.destroy();
  moodChartInstance = new Chart(ctx, { type:'line', data:data, options:{ responsive:true, scales:{y:{min:1,max:4,ticks:{stepSize:1}}}}});
}

// === ON LOAD ===
renderTodayUI();
renderDashboard();