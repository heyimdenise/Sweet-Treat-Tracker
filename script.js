
const calendarDays = document.getElementById("calendar-days");
const monthYear = document.getElementById("month-year");

const prevButton = document.getElementById("prev-month");
const nextButton = document.getElementById("next-month");

const drinkModal = document.getElementById("drink-modal");
const closeModal = document.getElementById("close-modal");
const selectedDate = document.getElementById("selected-date");

const drinkPhoto = document.getElementById("drink-photo");
const photoPreview = document.getElementById("photo-preview");
const uploadText = document.getElementById("upload-text");

const drinkName = document.getElementById("drink-name");
const cafeName = document.getElementById("cafe-name");
const drinkRating = document.getElementById("drink-rating");
const drinkNotes = document.getElementById("drink-notes");
const saveDrink = document.getElementById("save-drink");
const deleteDrink = document.getElementById("delete-drink");

const matchaCount = document.getElementById("matcha-count");
const cafeCount = document.getElementById("cafe-count");

// Start with the current month and year
const today = new Date();
let year = today.getFullYear();
let month = today.getMonth();

// Store all drink entries
const drinkEntries = {};

// Keep track of the selected calendar date
let currentDateKey = null;

// Store the uploaded photo
let uploadedPhoto = null;

// IndexedDB database
let db;

// Open / create the database
function openDatabase() {
    return new Promise((resolve, reject) => {

        const request = indexedDB.open("MatchaDiaryDB", 1);

        // Create the database structure
        request.onupgradeneeded = (event) => {
            const database = event.target.result;

            if (!database.objectStoreNames.contains("drinks")) {
                database.createObjectStore("drinks", {
                    keyPath: "date"
                });
            }
        };

        // Database opened successfully
        request.onsuccess = (event) => {
            db = event.target.result;
            console.log("Database opened successfully!");
            resolve();
        };

        // Handle database errors
        request.onerror = () => {
            reject(request.error);
        };
    });
}

// Save a drink to IndexedDB
function saveDrinkToDB(date, entry) {
    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            ["drinks"], "readwrite"
        );

        const store = transaction.objectStore("drinks");

        store.put({
            date: date,
            ...entry
        });

        transaction.oncomplete = () => {
            console.log("Drink saved to database!");
            resolve();
        };

        transaction.onerror = () => {
            reject(transaction.error);
        };

        transaction.onabort = () => {
            reject(transaction.error);
        };
    });
}

// Delete a drink from IndexedDB
function deleteDrinkFromDB(date) {
    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            ["drinks"], "readwrite"
        );

        const store = transaction.objectStore("drinks");

        store.delete(date);

        transaction.oncomplete = () => {
            console.log("Drink deleted from database!");
            resolve();
        };

        transaction.onerror = () => {
            reject(transaction.error);
        };

        transaction.onabort = () => {
            reject(transaction.error);
        };
    });
}

// Load all saved drinks from IndexedDB
function loadDrinksFromDB() {
    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            ["drinks"], "readonly"
        );

        const store = transaction.objectStore("drinks");
        const request = store.getAll();

        request.onsuccess = () => {

            const savedDrinks = request.result;

            savedDrinks.forEach((drink) => {
                drinkEntries[drink.date] = drink;
            });

            console.log("Saved drinks loaded!");
            resolve();
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

// Calculate monthly statistics
function updateMonthlyStats() {

    // Create a prefix for the selected month
    const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}-`;

    let totalMatchas = 0;
    const uniqueCafes = new Set();

    // Loop through all saved drink entries
    for (const date in drinkEntries) {

        // Only count entries from the selected month
        if (date.startsWith(monthPrefix)) {

            const entry = drinkEntries[date];

            // Count the drink
            totalMatchas++;

            // Add the café to the set
            if (entry.cafe) {
                uniqueCafes.add(
                    entry.cafe.trim().toLowerCase()
                );
            }
        }
    }

    // Update the statistics cards
    matchaCount.textContent = totalMatchas;
    cafeCount.textContent = uniqueCafes.size;
}

// Render the calendar
function renderCalendar() {

    // Clear the previous calendar
    calendarDays.innerHTML = "";

    // Update the month and year title
    const monthName = new Date(year, month, 1)
        .toLocaleString("en-US", { month: "long" });

    monthYear.textContent = `${monthName} ${year}`;
    
    // Update monthly statistics
    updateMonthlyStats();

    // Find the first weekday and number of days
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Add empty spaces before the first day
    for (let i = 0; i < firstDay; i++) {
        const emptyDay = document.createElement("div");
        calendarDays.appendChild(emptyDay);
    }

    // Add the numbered dates
    for (let day = 1; day <= daysInMonth; day++) {

        const dayBox = document.createElement("div");
        dayBox.classList.add("day");

        // Create a unique key for each date
        const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        // Create the date number
        const dayNumber = document.createElement("span");
        dayNumber.classList.add("day-number");
        dayNumber.textContent = day;

        dayBox.appendChild(dayNumber);

        // Check if a drink exists on this date
        const entry = drinkEntries[dateKey];

        if (entry) {
            dayBox.classList.add("has-drink");

            if (entry.photo) {
                dayBox.style.backgroundImage = `url("${entry.photo}")`;
            }
        }

        // Make each date clickable
        dayBox.addEventListener("click", () => {

            currentDateKey = dateKey;

            selectedDate.textContent = `${monthName} ${day}, ${year}`;

            // Reset the form or load an existing entry
            drinkName.value = entry?.name || "";
            cafeName.value = entry?.cafe || "";
            drinkRating.value = entry?.rating || "";
            drinkNotes.value = entry?.notes || "";

            drinkPhoto.value = "";
            uploadedPhoto = entry?.photo || null;

            // Show delete button only for existing entries
            if (entry) {
                deleteDrink.style.display = "block";
            } else {
                deleteDrink.style.display = "none";
            }

            if (uploadedPhoto) {
                photoPreview.src = uploadedPhoto;
                photoPreview.style.display = "block";
                uploadText.style.display = "none";
            } else {
                photoPreview.removeAttribute("src");
                photoPreview.style.display = "none";
                uploadText.style.display = "block";
            }

            drinkModal.style.display = "flex";
        });

        // Add the date to the calendar
        calendarDays.appendChild(dayBox);
    }
}

// Previous month button
prevButton.addEventListener("click", () => {

    month--;

    if (month < 0) {
        month = 11;
        year--;
    }

    renderCalendar();
});

// Next month button
nextButton.addEventListener("click", () => {

    month++;

    if (month > 11) {
        month = 0;
        year++;
    }

    renderCalendar();
});

// Close the popup when X is clicked
closeModal.addEventListener("click", () => {
    drinkModal.style.display = "none";
});

// Close the popup when Escape is pressed
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" &&
        drinkModal.style.display === "flex") {

        drinkModal.style.display = "none";
    }
});

// Preview and store the selected drink photo
drinkPhoto.addEventListener("change", () => {

    const file = drinkPhoto.files[0];

    if (file) {

        // Make sure the file is an image
        if (!file.type.startsWith("image/")) {
            alert("Please select an image file.");
            drinkPhoto.value = "";
            return;
        }

        const reader = new FileReader();

        // Prevent saving before the photo finishes loading
        saveDrink.disabled = true;

        reader.onload = () => {

            // Store the image data
            uploadedPhoto = reader.result;

            // Display the photo preview
            photoPreview.src = uploadedPhoto;
            photoPreview.style.display = "block";

            // Hide the upload text
            uploadText.style.display = "none";

            saveDrink.disabled = false;
        };

        reader.onerror = () => {
            alert("Unable to load the photo. Please try again.");
            saveDrink.disabled = false;
        };

        reader.readAsDataURL(file);
    }
});

// Save the drink entry
saveDrink.addEventListener("click", async () => {

    // Validate required fields
    if (!drinkName.value.trim() || !cafeName.value.trim()) {
        alert("Please enter the drink name and café name.");
        return;
    }

    if (!currentDateKey) {
        return;
    }

    // Create the drink object
    const date = currentDateKey;

    const entry = {
        name: drinkName.value.trim(),
        cafe: cafeName.value.trim(),
        rating: drinkRating.value,
        notes: drinkNotes.value.trim(),
        photo: uploadedPhoto
    };

    // Prevent repeated clicks while saving
    saveDrink.disabled = true;

    try {

        // Save the entry to IndexedDB
        await saveDrinkToDB(date, entry);

        // Update the JavaScript object
        drinkEntries[date] = entry;

        // Close the popup
        drinkModal.style.display = "none";

        // Refresh the calendar
        renderCalendar();

    } catch (error) {

        console.error("Error saving drink:", error);
        alert("Unable to save your drink. Please try again.");

    } finally {

        saveDrink.disabled = false;
    }
});

// Delete the selected drink entry
deleteDrink.addEventListener("click", async () => {

    // Make sure an entry exists
    if (!currentDateKey || !drinkEntries[currentDateKey]) {
        return;
    }

    // Ask the user to confirm deletion
    const confirmed = confirm(
        "Are you sure you want to delete this drink entry?"
    );

    if (!confirmed) {
        return;
    }

    const date = currentDateKey;

    // Prevent repeated clicks while deleting
    deleteDrink.disabled = true;
    saveDrink.disabled = true;

    try {
        // Delete the entry from IndexedDB
        await deleteDrinkFromDB(date);

        // Remove the entry from the JavaScript object
        delete drinkEntries[date];

        // Reset the selected entry
        currentDateKey = null;
        uploadedPhoto = null;

        // Close the popup
        drinkModal.style.display = "none";

        // Refresh the calendar
        renderCalendar();

    } catch (error) {
        console.error("Error deleting drink:", error);
        alert("Unable to delete your drink. Please try again.");

    } finally {
        deleteDrink.disabled = false;
        saveDrink.disabled = false;
    }
});

// Initialize the application
async function initializeApp() {

    try {

        // Open the database
        await openDatabase();

        // Retrieve previously saved drinks
        await loadDrinksFromDB();

        // Display the calendar
        renderCalendar();

    } catch (error) {

        console.error("Error initializing app:", error);
        alert("Unable to load the matcha diary database.");
    }
}

// Start the application
initializeApp();
