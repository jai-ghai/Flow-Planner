const runBtn = document.getElementById("runBtn");
const steps = Array.from(document.querySelectorAll("#steps li"));
const logs = document.getElementById("logs");

function setStepState(index, state, text) {
  const item = steps[index];
  if (!item) return;

  const dot = item.querySelector(".dot");
  dot.className = `dot ${state}`;
  item.querySelector("span:last-child").textContent = text;
}

function appendLog(message) {
  logs.textContent += `\n${message}`;
  logs.scrollTop = logs.scrollHeight;
}

runBtn.addEventListener("click", () => {
  logs.textContent = "[system] Run created (status: running)";
  let i = 0;

  const timer = setInterval(() => {
    if (i > 0) {
      setStepState(i - 1, "completed", `Step ${i} completed`);
      appendLog(`[worker] Step ${i} finished successfully`);
    }

    if (i < steps.length) {
      setStepState(i, "running", `Step ${i + 1} running`);
      appendLog(`[worker] Step ${i + 1} started`);
      i += 1;
      return;
    }

    appendLog("[system] Run completed");
    clearInterval(timer);
  }, 1100);
});
