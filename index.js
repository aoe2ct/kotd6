let stats = {};
const columns = [
    { key: 'civ', label: 'CIVILIZATION', className: 'civ', render: renderCivCell },
    { key: 'winRate', label: 'WINRATE', className: 'winRate', format: (value) => `${value.toFixed(1)}%` },
    { key: 'wins', label: 'WINS', className: 'wins' },
    { key: 'losses', label: 'LOSSES', className: 'losses' },
    { key: 'playerPicks', label: 'PICKS', className: 'playerPicks' },
    { key: 'playerBans', label: 'BANS', className: 'playerBans' },
    { key: 'adminBans', label: 'ADMIN BANS', className: 'adminBans' },
];

let params = new URLSearchParams(document.location.search);
let dataSource = params.get("dataSource");

async function loadData() {
    stats = {};

    const gamesResponse = await fetch(`${dataSource}games.json`);
    const games = await gamesResponse.json();

    const draftResponse = await fetch(`${dataSource}drafts.json`);
    const drafts = await draftResponse.json();

    calculateWinLossStats(games);
    calculateDraftActionStats(drafts);

    const statsByCiv = formatStatsForDisplay();


    //Create 3 different tables, offsetting the data. This makes 3 different tables with 17, 17, 16 civs
    //The last table gets an extra row to make it even and nice
    createTable(statsByCiv, columns, 0, 17);
    createTable(statsByCiv, columns, 17, 34);
    createTable(statsByCiv, columns, 34, undefined, true);
}

function calculateWinLossStats(games) {

    for (const game of games) {
        const { winningCiv, losingCiv } = game;
        if (!winningCiv || !losingCiv) continue;

        const winningRecord = ensureStatsRecord(winningCiv);
        const losingRecord = ensureStatsRecord(losingCiv);

        winningRecord.wins += 1;
        losingRecord.losses += 1;
    }

    for (const civ of Object.keys(stats)) {
        const { wins, losses } = stats[civ];
        const totalGames = wins + losses;
        stats[civ].winRate = totalGames === 0 ? 0 : (wins / totalGames) * 100;
    }
}

function calculateDraftActionStats(drafts) {
    const civDrafts = drafts?.civDrafts ?? [];

    civDrafts.forEach(({ draft = [] }) => {
        draft.forEach(({ map: civ, action, type }) => {
            if (!civ) return;

            const record = ensureStatsRecord(civ);
            if (type === 'admin' && action === 'ban') {
                record.adminBans += 1;
            } else if (type === 'player' && action === 'ban') {
                record.playerBans += 1;
            } else if (type === 'player' && action === 'pick') {
                record.playerPicks += 1;
            }
        });
    });
}

function formatStatsForDisplay() {
    return Object.entries(stats)
        .map(([civ, record]) => ({ civ, ...record }))
        .sort((a, b) => {
            if (b.winRate !== a.winRate) {
                return b.winRate - a.winRate;
            }
            if (b.wins !== a.wins) {
                return b.wins - a.wins;
            }
            return a.losses - b.losses;
        });
}

function ensureStatsRecord(civ) {
    if (!stats[civ]) {
        stats[civ] = {
            wins: 0,
            losses: 0,
            winRate: 0,
            adminBans: 0,
            playerBans: 0,
            playerPicks: 0,
        };
    }
    return stats[civ];
}

//By setting the endOffset to undefined the slice leaves the rest of the array
function createTable(data, columns, startOffset = null, endOffset = undefined, addExtra = false) {
    const container = document.getElementById('statsTable');
    if (!container) return;

    const table = document.createElement('table');
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');

    columns.forEach(({ key, label, className }) => {
        const th = document.createElement('th');
        th.textContent = label;
        th.className = className ?? key;
        headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    data.slice(startOffset, endOffset).forEach((row, i) => {
        const tr = document.createElement('tr');
        columns.forEach(({ key, format, className, render }) => {
            const td = document.createElement('td');
            const value = row[key];
            td.className = className ?? key;
            if (typeof render === 'function') {
                render(td, value, row, i);
            } else {
                td.textContent = typeof format === 'function' ? format(value, row) : value;
            }
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
    
    if (addExtra) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        
        tr.appendChild(td);
        tr.className = 'extraInfo'
        tbody.appendChild(tr);
    }

    table.appendChild(tbody);
    container.appendChild(table);
}

function renderCivCell(td, civ, row, i) {
    const wrapper = document.createElement('div');
    wrapper.className = 'civ-cell';
    
    if (!civ) {
        wrapper.textContent = 'Unknown';
        td.appendChild(wrapper);
        return;
    }
    
    const img = document.createElement('img');
    img.src = getCivImagePath(civ);
    img.alt = `${civ} emblem`;
    img.loading = 'lazy';
    img.onerror = () => img.remove();
    
    const label = document.createElement('span');
    label.textContent = `${civ}`;
    
    wrapper.appendChild(img);
    wrapper.appendChild(label);
    td.appendChild(wrapper);
}

function getCivImagePath(civ) {
    return `https://raw.githubusercontent.com/SiegeEngineers/aoe2cm2/refs/heads/master/public/images/civemblems/${civ.toLowerCase()}.png`;
}

window.addEventListener('DOMContentLoaded', loadData);