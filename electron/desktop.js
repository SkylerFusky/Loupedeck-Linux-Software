// Initialize Electron API if available
if (window.electronAPI) {
  electronAPI = window.electronAPI;

  // Display version information
  document.getElementById(
    "versionInfo"
  ).textContent = `Electron ${electronAPI.versions.electron} • Node ${electronAPI.versions.node}`;
}

let currentPageId = null;
let pages = [];
let currentPageData = null;

// ====== FUNCTION DECLARATIONS (moved to top for hoisting) ======

// Enhanced brightness control
function setBrightness(level) {
  document.getElementById("brightnessValue").textContent =
    Math.round(level * 100) + "%";
  apiCall(`/device/brightness/${level}`, { method: "POST" }).catch(
    () => { }
  );
}

// Electron-specific functions
function openWebInterface() {
  if (electronAPI) {
    electronAPI.openExternal("http://localhost:3001");
  } else {
    window.open("http://localhost:3001", "_blank");
  }
}

// Device control functions
async function refreshDevice() {
  try {
    await apiCall("/device/refresh", { method: "POST" });
    showSuccess("Device refreshed successfully");
  } catch (error) {
    // Error already shown by apiCall
  }
}

async function createNewPage() {
  // Clear previous values
  document.getElementById('pageId').value = '';
  document.getElementById('pageName').value = '';
  
  // Show modal
  document.getElementById('pageModal').style.display = 'flex';
}

function closePageModal() {
  document.getElementById('pageModal').style.display = 'none';
}

async function confirmCreatePage() {
  const id = parseInt(document.getElementById('pageId').value);
  const name = document.getElementById('pageName').value.trim();

  if (isNaN(id) || id < 0) {
    alert('Please enter a valid page ID (number)');
    return;
  }

  try {
    await apiCall("/pages", {
      method: "POST",
      body: JSON.stringify({ id, name: name || `Page ${id}` }),
    });
    showSuccess("Page created");
    closePageModal();
    loadPages();
  } catch (error) {
    // Error already shown
  }
}

// Enhanced status updates
async function updateStatus() {
  try {
    const status = await apiCall("/device/status");
    const statusDiv = document.getElementById("status");

    if (status.connected) {
      statusDiv.className = "status-indicator status-connected";
      statusDiv.innerHTML = `
                    <div class="status-dot"></div>
                    <span>Connected - ${status.deviceType} - Page ${status.currentPage}</span>
                    <button class="btn btn-small btn-secondary" onclick="refreshDevice()" title="Refresh Device" style="margin-left: 10px;">
                      🔄
                    </button>
                `;
    } else {
      statusDiv.className = "status-indicator status-disconnected";
      statusDiv.innerHTML = `
                    <div class="status-dot"></div>
                    <span>Device Disconnected</span>
                `;
    }

    // Update Electron backend status if available
    if (electronAPI) {
      const backendStatus = await electronAPI.getBackendStatus();
      // You could show additional backend status here
    }
  } catch (error) {
    const statusDiv = document.getElementById("status");
    statusDiv.className = "status-indicator status-disconnected";
    statusDiv.innerHTML = `
                <div class="status-dot"></div>
                <span>API Error</span>
            `;
  }
}

// ====== END FUNCTION DECLARATIONS ======

// API helper functions (same as before but with Electron integration)
async function apiCall(endpoint, options = {}) {
  try {
    const response = await fetch(`http://localhost:3001/api${endpoint}`, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    showError(`API Error: ${error.message}`);
    throw error;
  }
}

// Enhanced UI helper functions for Electron
function showError(message) {
  const existing = document.querySelector(".error");
  if (existing) existing.remove();

  const error = document.createElement("div");
  error.className = "error";
  error.innerHTML = `❌ ${message}`;
  document
    .querySelector(".container")
    .insertBefore(error, document.querySelector(".main-content"));

  // Show native dialog for critical errors
  if (electronAPI) {
    electronAPI.showMessageBox({
      type: "error",
      title: "Loupedeck Controller Error",
      message: message,
    });
  }

  setTimeout(() => error.remove(), 5000);
}

function showSuccess(message) {
  const existing = document.querySelector(".success");
  if (existing) existing.remove();

  const success = document.createElement("div");
  success.className = "success";
  success.innerHTML = `✅ ${message}`;
  document
    .querySelector(".container")
    .insertBefore(success, document.querySelector(".main-content"));

  setTimeout(() => success.remove(), 3000);
}

// Page management functions
async function loadPages() {
  try {
    pages = await apiCall("/pages");
    renderPageList();
  } catch (error) {
    document.getElementById("pageList").innerHTML =
      '<li style="color: red;">Error loading pages</li>';
  }
}

function renderPageList() {
  const pageList = document.getElementById("pageList");
  if (pages.length === 0) {
    pageList.innerHTML =
      '<li style="color: #718096; text-align: center; padding: 20px;">No pages found</li>';
    return;
  }

  pageList.innerHTML = pages
    .map(
      (page) =>
        `<li class="page-item ${page.id === currentPageId ? "active" : ""}" 
                 onclick="selectPage(${page.id})">
                <span>Page ${page.id}${page.name ? ` - ${page.name}` : ""
        }</span>
                <span style="opacity: 0.6; font-size: 12px;">${page.id === currentPageId ? "📍" : ""
        }</span>
            </li>`
    )
    .join("");
}

async function selectPage(pageId) {
  currentPageId = pageId;
  try {
    currentPageData = await apiCall(`/pages/${pageId}`);
    renderPageContent();
    renderPageList(); // Update active state
  } catch (error) {
    document.getElementById("pageContent").innerHTML =
      '<div class="error">Error loading page</div>';
  }
}

function renderPageContent() {
  if (!currentPageData) return;

  const content = document.getElementById("pageContent");
  content.innerHTML = `
            <div class="page-header">
                <div>
                    <h2>📄 Page ${currentPageData.id}</h2>
                    <div class="page-name-container">
                        <span id="pageNameDisplay" class="page-name-editable" onclick="makePageNameEditable()" title="Click to edit page name">
                            ${currentPageData.name || "Click to add name"}
                        </span>
                        <input type="text" id="pageNameInput" class="page-name-input" style="display: none;" 
                               onblur="savePageName()" onkeydown="handlePageNameKeydown(event)">
                    </div>
                </div>
                <div class="electron-controls">
                    <button class="btn btn-success" onclick="goToCurrentPage()">📱 Go to this page</button>
                    <button class="btn btn-danger" onclick="deletePage()">🗑️ Delete Page</button>
                </div>
            </div>

            <div class="section">
                <h3>🎛️ Knobs</h3>
                <div class="grid knobs-grid" id="knobsGrid">
                    ${renderKnobs()}
                </div>
                <button class="btn btn-primary" onclick="addKnob()" style="margin-top: 15px;">➕ Add Knob</button>
            </div>

            <div class="section">
                <h3>🖱️ Screen Elements</h3>
                <div class="grid elements-grid" id="elementsGrid">
                    ${renderElements()}
                </div>
                <button class="btn btn-primary" onclick="addElement()" style="margin-top: 15px;">➕ Add Element</button>
            </div>
        `;
}

function renderKnobs() {
  if (!currentPageData.knobs || currentPageData.knobs.length === 0) {
    return '<div style="grid-column: 1/-1; text-align: center; color: #718096; padding: 40px;">🎛️ No knobs configured<br><small>Add knobs to control rotary encoders</small></div>';
  }

  return currentPageData.knobs
    .map(
      (knob) => `
            <div class="card">
                <h4>🎛️ Knob: ${knob.knob_id}</h4>
                <div class="form-group">
                    <label>Display Text</label>
                    <input type="text" value="${knob.text || ""
        }" onchange="updateKnobText(${knob.id}, this.value)">
                </div>
                <div class="form-group">
                    <label>🔄 Rotate Up Action</label>
                    <select onchange="updateKnobAction(${knob.id
        }, 'asc', 'type', this.value)">
                        <option value="">None</option>
                        <option value="LINK" ${knob.action_asc_type === "LINK" ? "selected" : ""
        }>🌐 Open Link</option>
                        <option value="CMD" ${knob.action_asc_type === "CMD" ? "selected" : ""
        }>⚡ Run Command</option>
                        <option value="KEY" ${knob.action_asc_type === "KEY" ? "selected" : ""
        }>⌨️ Send Key</option>
                        <option value="PAGE" ${knob.action_asc_type === "PAGE" ? "selected" : ""
        }>📄 Go to Page</option>
                    </select>
                    <input type="text" placeholder="Action payload" value="${knob.action_asc_payload || ""
        }" 
                           onchange="updateKnobAction(${knob.id
        }, 'asc', 'payload', this.value)" style="margin-top: 5px;">
                </div>
                <div class="form-group">
                    <label>🔄 Rotate Down Action</label>
                    <select onchange="updateKnobAction(${knob.id
        }, 'desc', 'type', this.value)">
                        <option value="">None</option>
                        <option value="LINK" ${knob.action_desc_type === "LINK" ? "selected" : ""
        }>🌐 Open Link</option>
                        <option value="CMD" ${knob.action_desc_type === "CMD" ? "selected" : ""
        }>⚡ Run Command</option>
                        <option value="KEY" ${knob.action_desc_type === "KEY" ? "selected" : ""
        }>⌨️ Send Key</option>
                        <option value="PAGE" ${knob.action_desc_type === "PAGE" ? "selected" : ""
        }>📄 Go to Page</option>
                    </select>
                    <input type="text" placeholder="Action payload" value="${knob.action_desc_payload || ""
        }" 
                           onchange="updateKnobAction(${knob.id
        }, 'desc', 'payload', this.value)" style="margin-top: 5px;">
                </div>
                <div class="form-group">
                    <label>👆 Press Action</label>
                    <select onchange="updateKnobAction(${knob.id
        }, 'press', 'type', this.value)">
                        <option value="">None</option>
                        <option value="LINK" ${knob.action_press_type === "LINK" ? "selected" : ""
        }>🌐 Open Link</option>
                        <option value="CMD" ${knob.action_press_type === "CMD" ? "selected" : ""
        }>⚡ Run Command</option>
                        <option value="KEY" ${knob.action_press_type === "KEY" ? "selected" : ""
        }>⌨️ Send Key</option>
                        <option value="PAGE" ${knob.action_press_type === "PAGE" ? "selected" : ""
        }>📄 Go to Page</option>
                    </select>
                    <input type="text" placeholder="Action payload" value="${knob.action_press_payload || ""
        }" 
                           onchange="updateKnobAction(${knob.id
        }, 'press', 'payload', this.value)" style="margin-top: 5px;">
                </div>
                <button class="btn btn-danger" onclick="deleteKnob(${knob.id
        })" style="margin-top: 10px;">🗑️ Delete</button>
            </div>
        `
    )
    .join("");
}

function renderElements() {
  if (
    !currentPageData.screenElements ||
    currentPageData.screenElements.length === 0
  ) {
    return '<div style="grid-column: 1/-1; text-align: center; color: #718096; padding: 40px;">🖱️ No screen elements configured<br><small>Add elements to control touchscreen buttons</small></div>';
  }

  return currentPageData.screenElements
    .map(
      (element) => `
            <div class="card">
                <h4>🖱️ Element ${element.element_id}</h4>
                <div class="form-group">
                    <label>Position (1-12)</label>
                    <input type="number" min="1" max="12" value="${element.element_id
        }" 
                           onchange="updateElement(${element.id
        }, 'element_id', this.value)">
                </div>
                <div class="form-group">
                    <label>Type</label>
                    <select onchange="updateElement(${element.id
        }, 'type', this.value)">
                        <option value="BUTTON" ${element.type === "BUTTON" ? "selected" : ""
        }>🔘 Button</option>
                        <option value="TOGGLE" ${element.type === "TOGGLE" ? "selected" : ""
        }>🔄 Toggle</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Display Text</label>
                    <input type="text" value="${element.text || ""
        }" onchange="updateElement(${element.id
        }, 'text', this.value)">
                </div>
                <div class="form-group">
                    <label>Background Color</label>
                    <input type="color" value="${element.colour || "#667eea"
        }" onchange="updateElement(${element.id
        }, 'colour', this.value)">
                </div>
                <div class="form-group">
                    <label>Action Type</label>
                    <select onchange="updateElementAction(${element.id
        }, 'type', this.value)">
                        <option value="">None</option>
                        <option value="LINK" ${element.action_type === "LINK" ? "selected" : ""
        }>🌐 Open Link</option>
                        <option value="CMD" ${element.action_type === "CMD" ? "selected" : ""
        }>⚡ Run Command</option>
                        <option value="KEY" ${element.action_type === "KEY" ? "selected" : ""
        }>⌨️ Send Key</option>
                        <option value="HOTKEY" ${element.action_type === "HOTKEY" ? "selected" : ""
        }>🎹 Hotkey</option>
                        <option value="PAGE" ${element.action_type === "PAGE" ? "selected" : ""
        }>📄 Go to Page</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Action Payload</label>
                    <input type="text" value="${element.action_payload || ""
        }" 
                           onchange="updateElementAction(${element.id
        }, 'payload', this.value)" 
                           placeholder="URL, command, key name, or page number">
                </div>
                <button class="btn btn-danger" onclick="deleteElement(${element.id
        })" style="margin-top: 10px;">🗑️ Delete</button>
            </div>
        `
    )
    .join("");
}

// CRUD operation functions
// Inline page name editing functions
function makePageNameEditable() {
  const display = document.getElementById('pageNameDisplay');
  const input = document.getElementById('pageNameInput');
  
  // Set input value to current name or empty string
  input.value = currentPageData.name || '';
  
  // Hide display, show input
  display.style.display = 'none';
  input.style.display = 'inline-block';
  
  // Focus and select the text
  input.focus();
  input.select();
}

function handlePageNameKeydown(event) {
  if (event.key === 'Enter') {
    savePageName();
  } else if (event.key === 'Escape') {
    cancelPageNameEdit();
  }
}

function cancelPageNameEdit() {
  const display = document.getElementById('pageNameDisplay');
  const input = document.getElementById('pageNameInput');
  
  // Show display, hide input
  display.style.display = 'inline-block';
  input.style.display = 'none';
}

async function savePageName() {
  const display = document.getElementById('pageNameDisplay');
  const input = document.getElementById('pageNameInput');
  const newName = input.value.trim();
  
  // Update the current page data
  currentPageData.name = newName;
  
  // Update display text
  display.textContent = newName || 'Click to add name';
  
  // Show display, hide input
  display.style.display = 'inline-block';
  input.style.display = 'none';
  
  // Save to backend
  try {
    await updatePageName(newName);
  } catch (error) {
    // Error already handled by updatePageName
  }
}

async function updatePageName(name) {
  try {
    await apiCall(`/pages/${currentPageId}`, {
      method: "PUT",
      body: JSON.stringify({ name }),
    });
    showSuccess("Page name updated");
    loadPages();
  } catch (error) {
    // Error already shown
  }
}

async function goToCurrentPage() {
  try {
    await apiCall(`/device/page/${currentPageId}`, { method: "POST" });
    showSuccess(`Switched to page ${currentPageId}`);
    updateStatus();
  } catch (error) {
    // Error already shown
  }
}

async function deletePage() {
  if (confirm(`Are you sure you want to delete page ${currentPageId}?`)) {
    try {
      await apiCall(`/pages/${currentPageId}`, { method: "DELETE" });
      showSuccess("Page deleted");
      loadPages();
      document.getElementById("pageContent").innerHTML =
        '<div class="loading">Select a page to edit</div>';
      currentPageId = null;
    } catch (error) {
      // Error already shown
    }
  }
}

// Simplified update functions (you can expand these with full CRUD as needed)
async function updateKnobText(knobId, text) {
  try {
    await apiCall(`/knobs/${knobId}`, {
      method: "PUT",
      body: JSON.stringify({ text }),
    });
    showSuccess("Knob text updated");
  } catch (error) {
    // Error already shown by apiCall
  }
}

async function updateKnobAction(knobId, actionType, field, value) {
  try {
    // Get current knob data to preserve other fields
    const knob = currentPageData.knobs.find(k => k.id === knobId);
    if (!knob) return;
    
    // Prepare full update data
    const updateData = {
      text: knob.text,
      actionASC: {
        type: knob.action_asc_type || '',
        payload: knob.action_asc_payload || ''
      },
      actionDESC: {
        type: knob.action_desc_type || '',
        payload: knob.action_desc_payload || ''
      },
      actionPRESS: {
        type: knob.action_press_type || '',
        payload: knob.action_press_payload || ''
      }
    };
    
    // Update the specific field
    if (actionType === 'asc') {
      if (field === 'type') {
        updateData.actionASC.type = value;
      } else if (field === 'payload') {
        updateData.actionASC.payload = value;
      }
    } else if (actionType === 'desc') {
      if (field === 'type') {
        updateData.actionDESC.type = value;
      } else if (field === 'payload') {
        updateData.actionDESC.payload = value;
      }
    } else if (actionType === 'press') {
      if (field === 'type') {
        updateData.actionPRESS.type = value;
      } else if (field === 'payload') {
        updateData.actionPRESS.payload = value;
      }
    }
    
    await apiCall(`/knobs/${knobId}`, {
      method: "PUT",
      body: JSON.stringify(updateData),
    });
    showSuccess("Knob action updated");
  } catch (error) {
    // Error already shown by apiCall
  }
}

async function updateElement(elementId, field, value) {
  try {
    // Get current element data to preserve other fields
    const element = currentPageData.screenElements.find(e => e.id === elementId);
    if (!element) return;
    
    const updateData = {
      type: element.type,
      colour: element.colour,
      image: element.image,
      touched: element.touched,
      text: element.text,
      [field]: field === 'element_id' ? parseInt(value) : value
    };
    
    await apiCall(`/elements/${elementId}`, {
      method: "PUT",
      body: JSON.stringify(updateData),
    });
    showSuccess("Element updated");
    
    // Refresh page data if position changed
    if (field === 'element_id') {
      await selectPage(currentPageId);
    }
  } catch (error) {
    // Error already shown by apiCall
  }
}

async function updateElementAction(elementId, field, value) {
  try {
    // Get current element data to preserve other fields
    const element = currentPageData.screenElements.find(e => e.id === elementId);
    if (!element) return;
    
    const updateData = {
      type: element.type,
      colour: element.colour,
      image: element.image,
      touched: element.touched,
      text: element.text,
    };
    
    if (field === 'type') {
      updateData.action = { type: value, payload: element.action_payload || '' };
    } else if (field === 'payload') {
      updateData.action = { type: element.action_type || '', payload: value };
    }
    
    await apiCall(`/elements/${elementId}`, {
      method: "PUT",
      body: JSON.stringify(updateData),
    });
    showSuccess("Element action updated");
  } catch (error) {
    // Error already shown by apiCall
  }
}

async function deleteKnob(knobId) {
  if (confirm("Delete this knob?")) {
    try {
      await apiCall(`/knobs/${knobId}`, { method: "DELETE" });
      showSuccess("Knob deleted");
      // Refresh the page data to remove the deleted knob
      await selectPage(currentPageId);
    } catch (error) {
      // Error already shown by apiCall
    }
  }
}

async function deleteElement(elementId) {
  if (confirm("Delete this element?")) {
    try {
      await apiCall(`/elements/${elementId}`, { method: "DELETE" });
      showSuccess("Element deleted");
      // Refresh the page data to remove the deleted element
      await selectPage(currentPageId);
    } catch (error) {
      // Error already shown by apiCall
    }
  }
}

async function addKnob() {
  const knobIds = [
    "knobTL",
    "knobCL", 
    "knobBL",
    "knobTR",
    "knobCR",
    "knobBR",
  ];
  const availableKnobs = knobIds.filter(
    (id) => !currentPageData.knobs.some((knob) => knob.knob_id === id)
  );

  if (availableKnobs.length === 0) {
    alert("All knob positions are already configured for this page");
    return;
  }

  // Populate the knob select dropdown
  const knobSelect = document.getElementById('knobSelect');
  knobSelect.innerHTML = '<option value="">Choose a position...</option>';
  availableKnobs.forEach(id => {
    knobSelect.innerHTML += `<option value="${id}">${id}</option>`;
  });

  // Clear previous values
  document.getElementById('knobText').value = '';
  
  // Show modal
  document.getElementById('knobModal').style.display = 'flex';
}

function closeKnobModal() {
  document.getElementById('knobModal').style.display = 'none';
}

async function confirmAddKnob() {
  const knobId = document.getElementById('knobSelect').value;
  const knobText = document.getElementById('knobText').value.trim();
  
  if (!knobId) {
    alert('Please select a knob position');
    return;
  }
  
  try {
    await apiCall(`/pages/${currentPageId}/knobs`, {
      method: "POST",
      body: JSON.stringify({
        id: knobId,
        text: knobText || `Knob ${knobId}`,
        actionASC: { type: "", payload: "" },
        actionDESC: { type: "", payload: "" },
        actionPRESS: { type: "", payload: "" }
      }),
    });
    showSuccess("Knob added successfully");
    closeKnobModal();
    // Refresh the page data to show the new knob
    await selectPage(currentPageId);
  } catch (error) {
    // Error already shown by apiCall
  }
}

async function addElement() {
  // Clear previous values
  document.getElementById('elementPosition').value = '';
  document.getElementById('elementText').value = '';
  document.getElementById('elementType').value = 'BUTTON';
  document.getElementById('elementColor').value = '#667eea';
  
  // Show modal
  document.getElementById('elementModal').style.display = 'flex';
}

function closeElementModal() {
  document.getElementById('elementModal').style.display = 'none';
}

async function confirmAddElement() {
  const elementId = parseInt(document.getElementById('elementPosition').value);
  const elementText = document.getElementById('elementText').value.trim();
  const elementType = document.getElementById('elementType').value;
  const elementColor = document.getElementById('elementColor').value;
  
  if (!elementId || elementId < 1 || elementId > 12) {
    alert('Please enter a valid position between 1 and 12');
    return;
  }
  
  // Check if this position is already taken
  const existingElement = currentPageData.screenElements?.find(
    (element) => element.element_id === elementId
  );
  
  if (existingElement) {
    alert(`Position ${elementId} is already occupied by another element`);
    return;
  }
  
  try {
    await apiCall(`/pages/${currentPageId}/elements`, {
      method: "POST",
      body: JSON.stringify({
        id: elementId,
        type: elementType,
        colour: elementColor,
        image: null,
        touched: false,
        text: elementText || `Button ${elementId}`,
        action: { type: "", payload: "" }
      }),
    });
    showSuccess("Screen element added successfully");
    closeElementModal();
    // Refresh the page data to show the new element
    await selectPage(currentPageId);
  } catch (error) {
    // Error already shown by apiCall
  }
}

// Initialize the application
updateStatus();
loadPages();

// Update status every 5 seconds
setInterval(updateStatus, 5000);

// Set initial brightness display
document.getElementById("brightnessValue").textContent = "100%";

// Add keyboard event handlers for modals
document.addEventListener('keydown', function(event) {
  if (event.key === 'Escape') {
    // Close any open modals
    closePageModal();
    closeKnobModal();
    closeElementModal();
  }
});

// Click outside modal to close
document.addEventListener('click', function(event) {
  if (event.target.classList.contains('modal')) {
    closePageModal();
    closeKnobModal();
    closeElementModal();
  }
});

console.log("Loupedeck Controller Desktop App loaded");
