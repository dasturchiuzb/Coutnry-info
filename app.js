const autoCompleteInput = document.querySelector('.autocompleteInput')
const submitBtn = document.querySelector('.submitBtn')
const formContainer = document.querySelector('.form_container')
const countryInfoContainer = document.querySelector('.countryInfoContainer')

autoCompleteInput.addEventListener('input', onInputChange)

getCountryData()

let countryNames = []
let timeInterval = null

async function getCountryData() {
    const countryResource = await fetch('https://restcountries.com/v3.1/all')
    const data = await countryResource.json()

    countryNames = data.map(country => country.name.common)
}

// ================= BORDER FUNCTION =================
async function getBorderNames(borders){
    if(!borders) return "Yo'q"

    const res = await fetch(
        `https://restcountries.com/v3.1/alpha?codes=${borders.join(",")}`
    )

    const data = await res.json()

    return data.map(c => c.name.common).join(", ")
}

// ================= AUTOCOMPLETE =================
function onInputChange() {

    removeAutoCompleteDropdown()

    const value = autoCompleteInput.value.toLowerCase()

    if(value.length !== 0){
        submitBtn.classList.remove('active')
    }
    else{
        submitBtn.classList.add('active')
        return
    }

    const filteredNames = []

    countryNames.forEach((countryName) => {
        if(countryName.substr(0, value.length).toLowerCase() === value)
            filteredNames.push(countryName)
    })

    createAutoCompleteDropdown(filteredNames)
}

function createAutoCompleteDropdown(list) {
    const ul = document.createElement('ul')
    ul.id = "autoCompleteList"

    list.forEach(country => {
        const li = document.createElement('li')
        const countryBtn = document.createElement('button')

        countryBtn.innerHTML = country
        countryBtn.addEventListener('click', onCountryButtonClik)

        li.appendChild(countryBtn)
        ul.appendChild(li)
    })

    formContainer.appendChild(ul)
}

function removeAutoCompleteDropdown(){
    const listEl = document.getElementById('autoCompleteList')
    if(listEl) listEl.remove()
}

function onCountryButtonClik(e) {
    autoCompleteInput.value = e.target.innerHTML
    removeAutoCompleteDropdown()
}

// ================= SEARCH =================
submitBtn.addEventListener('click', async (e)=> {
    e.preventDefault()

    removeAutoCompleteDropdown()

    const countryInfoURL =
        `https://restcountries.com/v3.1/name/${autoCompleteInput.value}?fullText=true`

    try{

        const response = await fetch(countryInfoURL)

        if(!response.ok){
            throw new Error("Enter a valid country name")
        }

        const data = await response.json()
        const country = data[0]

        // 🔥 BORDER OLISH
        const borderNames = await getBorderNames(country.borders)

        countryInfoContainer.innerHTML = `
        <img src="${country.flags.svg}" alt="">
        <h2>${country.name.common}</h2>

        <table border="1">
            <tr class="hoverRow">
                <th>Davlat nomi:</th>
                <td>${country.name.common}</td>
            </tr>
            <tr class="hoverRow">
                <th>Maydon:</th>
                <td>${country.area.toLocaleString()} km<sup>2</sup></td>
            </tr>
            <tr class="hoverRow">
                <th>Poytaxt:</th>
                <td>${country.capital ? country.capital[0] : "N/A"}</td>
            </tr>
            <tr class="hoverRow">
                <th>Qit'a:</th>
                <td>${country.continents[0]}</td>
            </tr>
            <tr class="hoverRow">
                <th>Aholi:</th>
                <td>${country.population.toLocaleString()}</td>
            </tr>
            <tr class="hoverRow">
                <th>Valyuta:</th>
                <td>${country.currencies
                    ? Object.values(country.currencies)[0].name +
                    " (" + Object.values(country.currencies)[0].symbol + ")"
                    : "N/A"}
                </td>
            </tr>
            <tr class="hoverRow">
                <th>Til:</th>
                <td>${Object.values(country.languages || {}).join(", ")}</td>
            </tr>
            <tr class="hoverRow">
                <th>Chegaradosh davlatlar:</th>
                <td>${borderNames}</td>
            </tr>
            <tr class="hoverRow">
            <th>Vaqt zonasi:</th>
            <td>

            <div style="display:flex;align-items:center;justify-content:center;gap:6px;">

            <!-- UTC -->
            <span id="tzText"></span>

            <!-- LIVE CLOCK -->
            <span id="tzClock" style="font-weight:bold;color:green;"></span>

            <!-- ICON -->
            <img 
                id="toggleTimezoneBtn"
                src="https://cdn-icons-png.flaticon.com/512/271/271228.png"
                style="width:12px;height:12px;cursor:pointer;"
            >

        </div>

        <!-- CITY TIMES -->
        <div id="allCityTimes" style="display:none;margin-top:10px;text-align:center;"></div>

        </td>
        </tr>
        </table>
        `
        startTimezoneClock(country.timezones)
        setupRegionData(country.name.common)

        setTimeout(() => {

        const tds = document.querySelectorAll(".countryInfoContainer td")

        tds.forEach(td => {

        // mouse bilan belgilashga xalaqit bermaslik
        td.style.userSelect = "text"
        td.style.cursor = "text"

        // CLICK COPY (ixtiyoriy)
        td.addEventListener("click", () => {

            navigator.clipboard.writeText(td.innerText)

            td.style.background = "#22b455"
            td.style.color = "#fff"
            td.style.transform = "scale(1.05)"

            setTimeout(() => {
                td.style.background = ""
                td.style.color = ""
                td.style.transform = "scale(1)"
            }, 400)
        })

    })

}, 100)

    } catch(error){
        countryInfoContainer.innerHTML =
            `<h3>Error: ${error.message}</h3>`
    }
})
// ================= TIMEZONE CLOCK (FIXED) =================
function startTimezoneClock(timezones) {
    const tzText = document.getElementById("tzText")
    const tzClock = document.getElementById("tzClock")

    if (!timezones || !timezones.length) {
        tzText.innerText = "N/A"
        tzClock.innerText = ""
        return
    }

    const tz = timezones[0]
    tzText.innerText = tz

    clearInterval(timeInterval)

    function parseOffset(tz) {
        const match = tz.match(/([+-]\d{2}):?(\d{2})?/)
        if (!match) return 0

        const hours = parseInt(match[1])
        const mins = match[2] ? parseInt(match[2]) : 0

        return hours * 60 + mins
    }

    const offsetMin = parseOffset(tz)

    function update() {
        const now = new Date()
        const utc = now.getTime() + now.getTimezoneOffset() * 60000
        const target = new Date(utc + offsetMin * 60000)

        tzClock.innerText = target.toLocaleTimeString("en-GB")
    }

    update()
    timeInterval = setInterval(update, 1000)
}
async function setupRegionData(countryName) {

    const btn = document.getElementById("toggleTimezoneBtn")
    const container = document.getElementById("allCityTimes")

    if (!btn || !container) return

    let opened = false

    btn.addEventListener("click", async () => {

        opened = !opened

        if (!opened) {
            container.style.display = "none"
            return
        }

        container.style.display = "block"

        try {
            // JSON FILE O'QISH
            const response = await fetch("./time_zones.json")
            const data = await response.json()

            const cleanName = countryName.trim()
            const countryData = data[cleanName]

            if (!countryData) {
                container.innerHTML = "No region data"
                return
            }

            const regions = countryData.regions
            const utc = countryData.utc

            container.innerHTML = ""

function parseOffset(utcString) {
    const match = utcString.match(/([+-]\d{2}):?(\d{2})?/)

    if (!match) return 0

    const hours = parseInt(match[1])
    const minutes = match[2] ? parseInt(match[2]) : 0

    return hours * 60 + minutes
}

function updateRegionTimes() {
    container.innerHTML = ""

    const offsetMin = parseOffset(countryData.utc)

    countryData.regions.forEach(region => {

        const now = new Date()

        const utc =
            now.getTime() +
            now.getTimezoneOffset() * 60000

        const target =
            new Date(utc + offsetMin * 60000)

        const liveTime =
            target.toLocaleTimeString("en-GB")

        container.innerHTML += `
            <div style="
                display:flex;
                justify-content:space-between;
                align-items:center;
                padding:8px;
                border-bottom:1px solid #ddd;
            ">
                <span>${region}</span>

                <span style="color:blue;font-weight:bold;">
                    ${countryData.utc}
                </span>

                <span style="color:green;font-weight:bold;">
                    ${liveTime}
                </span>
            </div>
        `
    })
}

updateRegionTimes()

setInterval(updateRegionTimes, 1000)

        } catch(error) {
            container.innerHTML = "JSON error"
            console.log(error)
        }
    })
}