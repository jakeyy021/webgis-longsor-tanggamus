
// ==========================================
// 1. KONFIGURASI KONEKSI GEOSERVER
// ==========================================

// Jika alamat Quick Tunnel berubah, cukup ubah URL ini.
const geoserverBaseURL =
    'https://clark-thereof-printing-copyrights.trycloudflare.com/geoserver';

const geoserverURL =
    `${geoserverBaseURL}/longsor/wms`;

const geoserverWMS =
    `${geoserverBaseURL}/longsor/wms`;

const wfsURL =
    `${geoserverBaseURL}/longsor/ows`;

const wcsURL =
    `${geoserverBaseURL}/longsor/wcs`;


// ==========================================
// 2. MEMBUAT PETA DASAR
// ==========================================

const map = L.map('map', {
    center: [-5.45, 104.65],
    zoom: 9,
    zoomControl: true
});


// ==========================================
// 3. BASEMAP OPENSTREETMAP
// ==========================================

const osm = L.tileLayer(
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
    }
).addTo(map);


// ==========================================
// 4. LAYER KERENTANAN LONGSOR
// ==========================================

const longsor = L.tileLayer.wms(geoserverURL, {
    layers: 'longsor:LONGSOR_LAMPUNG',
    format: 'image/png',
    transparent: true,
    version: '1.1.1',
    opacity: 0.85
});


// ==========================================
// 5. LAYER KEMIRINGAN LERENG
// ==========================================

const slope = L.tileLayer.wms(geoserverURL, {
    layers: 'longsor:SLOPE_TANGGAMUSS',
    format: 'image/png',
    transparent: true,
    version: '1.1.1',
    opacity: 0.65
});


// ==========================================
// 6. LAYER BATAS KABUPATEN
// ==========================================

const batas = L.tileLayer.wms(geoserverURL, {
    layers: 'longsor:Batas_Kabupaten',
    format: 'image/png',
    transparent: true,
    version: '1.1.1'
});


// ==========================================
// 7. LAYER JARINGAN JALAN
// ==========================================

const jalan = L.tileLayer.wms(geoserverURL, {
    layers: 'longsor:JALAN_TANGGAMUS',
    format: 'image/png',
    transparent: true,
    version: '1.1.1'
});


// ==========================================
// 8. LAYER PERMUKIMAN
// ==========================================

const permukiman = L.tileLayer.wms(geoserverURL, {
    layers: 'longsor:PERMUKIMAN_TANGGAMUS1',
    format: 'image/png',
    transparent: true,
    version: '1.1.1'
});


// ==========================================
// 9. MENAMPILKAN LAYER DEFAULT
// ==========================================

longsor.addTo(map);
batas.addTo(map);
jalan.addTo(map);
permukiman.addTo(map);


// ==========================================
// 10. KONTROL LAYER
// ==========================================

const baseMaps = {
    "OpenStreetMap": osm
};

const overlayMaps = {
    "Kerentanan Longsor": longsor,
    "Kemiringan Lereng": slope,
    "Batas Kabupaten": batas,
    "Jaringan Jalan": jalan,
    "Permukiman": permukiman
};

L.control.layers(
    baseMaps,
    overlayMaps,
    {
        collapsed: false,
        position: 'topright'
    }
).addTo(map);


// ==========================================
// 11. SKALA PETA
// ==========================================

L.control.scale({
    position: 'bottomleft',
    metric: true,
    imperial: false
}).addTo(map);


// ==========================================
// 12. KOORDINAT KURSOR
// ==========================================

const coordinateControl = L.control({
    position: 'bottomright'
});

coordinateControl.onAdd = function () {

    const div = L.DomUtil.create(
        'div',
        'coordinate-display'
    );

    div.innerHTML = 'Koordinat: -';

    div.style.background = 'white';
    div.style.padding = '7px 10px';
    div.style.border = '1px solid #999';
    div.style.borderRadius = '4px';
    div.style.fontSize = '12px';

    return div;
};

coordinateControl.addTo(map);

map.on('mousemove', function (event) {

    const lat = event.latlng.lat.toFixed(5);
    const lng = event.latlng.lng.toFixed(5);

    document.querySelector(
        '.coordinate-display'
    ).innerHTML = `Koordinat: ${lat}, ${lng}`;
});


// ==========================================
// 13. FITUR INFORMASI ATRIBUT
// GETFEATUREINFO
// ==========================================

// Urutan prioritas identifikasi.
const identifyLayers = [

    {
        name: 'Permukiman',
        layer: 'longsor:PERMUKIMAN_TANGGAMUS1',
        leafletLayer: permukiman,
        type: 'vector'
    },

    {
        name: 'Jaringan Jalan',
        layer: 'longsor:JALAN_TANGGAMUS',
        leafletLayer: jalan,
        type: 'vector'
    },

    {
        name: 'Batas Kabupaten',
        layer: 'longsor:Batas_Kabupaten',
        leafletLayer: batas,
        type: 'vector'
    },

    {
        name: 'Kerentanan Longsor',
        layer: 'longsor:LONGSOR_LAMPUNG',
        leafletLayer: longsor,
        type: 'raster'
    },

    {
        name: 'Kemiringan Lereng',
        layer: 'longsor:SLOPE_TANGGAMUSS',
        leafletLayer: slope,
        type: 'raster'
    }

];


// Mengamankan teks atribut.
function escapeHTML(value) {

    return String(value ?? '-').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);

}


// Membuat permintaan GetFeatureInfo.
async function getLayerInfo(layerConfig, event) {

    const bounds = map.getBounds();
    const crs = map.options.crs;

    const sw = crs.project(bounds.getSouthWest());
    const ne = crs.project(bounds.getNorthEast());

    const point = map.latLngToContainerPoint(event.latlng);
    const size = map.getSize();

    const params = new URLSearchParams({

        SERVICE: 'WMS',
        VERSION: '1.1.1',
        REQUEST: 'GetFeatureInfo',

        SRS: crs.code,

        BBOX: `${sw.x},${sw.y},${ne.x},${ne.y}`,

        WIDTH: size.x,
        HEIGHT: size.y,

        X: Math.round(point.x),
        Y: Math.round(point.y),

        LAYERS: layerConfig.layer,
        QUERY_LAYERS: layerConfig.layer,

        INFO_FORMAT: 'application/json',
        FEATURE_COUNT: '5',
        BUFFER: '5'

    });

    const response = await fetch(
        `${geoserverWMS}?${params.toString()}`
    );

    if (!response.ok) {

        throw new Error(
            `GetFeatureInfo gagal: HTTP ${response.status}`
        );

    }

    const data = await response.json();

    return data;

}


// Menangani klik pada peta.
map.on('click', async function (event) {

    // Memeriksa seluruh layer yang sedang aktif.
    const activeLayers = identifyLayers.filter(item =>
        map.hasLayer(item.leafletLayer)
    );

    if (activeLayers.length === 0) {
        return;
    }

    const popup = L.popup({
        maxWidth: 350,
        maxHeight: 350
    })
    .setLatLng(event.latlng)
    .setContent('Memeriksa informasi objek...')
    .openOn(map);

    try {

        let foundFeature = null;
        let foundLayer = null;

        // Memeriksa layer berdasarkan urutan prioritas.
        for (const layerConfig of activeLayers) {

            const data = await getLayerInfo(
                layerConfig,
                event
            );

            if (
                data.features &&
                data.features.length > 0
            ) {

                foundFeature = data.features[0];
                foundLayer = layerConfig;

                break;

            }

        }

        if (!foundFeature) {

            popup.setContent(
                'Tidak ditemukan objek pada lokasi yang dipilih.'
            );

            return;

        }

        let content = `
            <div>
                <b>INFORMASI OBJEK</b>
                <hr>
                <b>Jenis Layer:</b>
                ${escapeHTML(foundLayer.name)}
                <hr>
        `;

        // Informasi raster.
        if (foundLayer.type === 'raster') {

            content += interpretRaster(
                foundLayer.name,
                foundFeature.properties || {}
            );

        }

        // Informasi vektor.
        else {

            Object.entries(
                foundFeature.properties || {}
            ).forEach(([key, value]) => {

                content += `
                    <b>${escapeHTML(key)}:</b>
                    ${escapeHTML(value)}<br>
                `;

            });

        }

        content += '</div>';

        popup.setContent(content);

    }

    catch (error) {

        console.error(
            'Kesalahan GetFeatureInfo:',
            error
        );

        popup.setContent(
            'Gagal mengambil informasi objek. Periksa Console.'
        );

    }

});


// ==========================================
// 14. DOWNLOAD DATA VEKTOR (WFS)
// ==========================================

const downloadLayers = [

    {
        name: 'Batas Kabupaten',
        typeName: 'longsor:Batas_Kabupaten',
        filename: 'Batas_Kabupaten.geojson'
    },

    {
        name: 'Jaringan Jalan',
        typeName: 'longsor:JALAN_TANGGAMUS',
        filename: 'Jaringan_Jalan_Tanggamus.geojson'
    },

    {
        name: 'Permukiman',
        typeName: 'longsor:PERMUKIMAN_TANGGAMUS1',
        filename: 'Permukiman_Tanggamus.geojson'
    }

];


// Membuat panel download.
const downloadControl = L.control({
    position: 'topleft'
});

downloadControl.onAdd = function () {

    const container = L.DomUtil.create(
        'div',
        'download-panel'
    );

    container.style.background = '#ffffff';
    container.style.padding = '12px';
    container.style.border = '1px solid #999';
    container.style.borderRadius = '6px';
    container.style.width = '190px';
    container.style.boxShadow = '0 1px 5px #999';

    container.innerHTML = `
        <b style="display:block;margin-bottom:8px;">
            DOWNLOAD DATA
        </b>

        <div id="download-list"></div>

        <div id="download-status"
             style="font-size:11px;margin-top:8px;">
        </div>
    `;

    L.DomEvent.disableClickPropagation(container);
    L.DomEvent.disableScrollPropagation(container);

    return container;

};

downloadControl.addTo(map);


// Membuat daftar tombol download.
const downloadList = document.getElementById(
    'download-list'
);


// Fungsi unduh file.
async function downloadFile(url, filename, button, status) {

    button.disabled = true;

    try {

        status.textContent = 'Sedang menyiapkan file...';

        const response = await fetch(url);

        if (!response.ok) {

            throw new Error(
                `HTTP ${response.status}`
            );

        }

        const blob = await response.blob();

        if (blob.size === 0) {
            throw new Error('File kosong.');
        }

        const objectURL = URL.createObjectURL(blob);

        const link = document.createElement('a');

        link.href = objectURL;
        link.download = filename;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => {
            URL.revokeObjectURL(objectURL);
        }, 1000);

        status.textContent = 'Unduhan berhasil.';

    }

    catch (error) {

        console.error('Kesalahan download:', error);

        status.textContent =
            'Unduhan gagal. Periksa Console.';

    }

    finally {

        button.disabled = false;

    }

}


// Membuat tombol WFS.
downloadLayers.forEach(layer => {

    const button = document.createElement('button');

    button.textContent = 'Unduh ' + layer.name;

    button.style.display = 'block';
    button.style.width = '100%';
    button.style.padding = '7px';
    button.style.marginBottom = '5px';
    button.style.border = '1px solid #aaa';
    button.style.borderRadius = '4px';
    button.style.cursor = 'pointer';
    button.style.background = '#f2f5f8';

    button.addEventListener('click', async function () {

        const status = document.getElementById(
            'download-status'
        );

        const params = new URLSearchParams({

            service: 'WFS',
            version: '1.0.0',
            request: 'GetFeature',
            typeName: layer.typeName,
            outputFormat: 'application/json'

        });

        const url = `${wfsURL}?${params.toString()}`;

        await downloadFile(
            url,
            layer.filename,
            button,
            status
        );

    });

    downloadList.appendChild(button);

});


// ==========================================
// 15. DOWNLOAD DATA RASTER (WCS)
// ==========================================

const rasterDownloadLayers = [

    {
        name: 'Kerentanan Longsor',
        coverageId: 'longsor__LONGSOR_LAMPUNG',
        filename: 'LONGSOR_LAMPUNG.tif'
    },

    {
        name: 'Kemiringan Lereng',
        coverageId: 'longsor__SLOPE_TANGGAMUSS',
        filename: 'SLOPE_TANGGAMUSS.tif'
    }

];


// Judul bagian download raster.
const rasterHeading = document.createElement('div');

rasterHeading.innerHTML =
    '<b style="display:block;margin:12px 0 8px;">DOWNLOAD DATA RASTER</b>';

downloadList.appendChild(rasterHeading);


// Membuat tombol download raster.
rasterDownloadLayers.forEach(layer => {

    const button = document.createElement('button');

    button.textContent = 'Unduh ' + layer.name;

    button.style.display = 'block';
    button.style.width = '100%';
    button.style.padding = '7px';
    button.style.marginBottom = '5px';
    button.style.border = '1px solid #aaa';
    button.style.borderRadius = '4px';
    button.style.cursor = 'pointer';
    button.style.background = '#eef5ff';

    button.addEventListener('click', async function () {

        const status = document.getElementById(
            'download-status'
        );

        button.disabled = true;

        try {

            status.textContent =
                'Sedang menyiapkan ' + layer.name + '...';

            const params = new URLSearchParams({

                service: 'WCS',
                version: '2.0.1',
                request: 'GetCoverage',
                coverageId: layer.coverageId,
                format: 'image/tiff'

            });

            const response = await fetch(
                `${wcsURL}?${params.toString()}`
            );

            if (!response.ok) {

                throw new Error(
                    `WCS gagal: HTTP ${response.status}`
                );

            }

            const contentType =
                response.headers.get('content-type') || '';

            if (
                contentType.includes('xml') ||
                contentType.includes('json') ||
                contentType.includes('text')
            ) {

                throw new Error(
                    'GeoServer mengembalikan pesan kesalahan, bukan GeoTIFF.'
                );

            }

            const blob = await response.blob();

            if (blob.size === 0) {
                throw new Error('File raster kosong.');
            }

            const objectURL = URL.createObjectURL(blob);

            const link = document.createElement('a');

            link.href = objectURL;
            link.download = layer.filename;

            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => {
                URL.revokeObjectURL(objectURL);
            }, 1000);

            status.textContent =
                'Berhasil mengunduh ' + layer.name;

        }

        catch (error) {

            console.error('Kesalahan WCS:', error);

            status.textContent =
                'Unduhan gagal. Periksa Console.';

        }

        finally {

            button.disabled = false;

        }

    });

    downloadList.appendChild(button);

});


// ==========================================
// 16. INTERPRETASI NILAI RASTER
// ==========================================

function interpretRaster(layerName, properties) {

    const rawValue = properties?.GRAY_INDEX;

    if (rawValue === undefined || rawValue === null) {

        return 'Nilai piksel tidak tersedia.';

    }

    const value = Number(rawValue);

    if (!Number.isFinite(value)) {

        return 'Nilai piksel tidak valid.';

    }


    // KERENTANAN LONGSOR
    if (layerName === 'Kerentanan Longsor') {

        let kelas = 'Tidak terklasifikasi';

        if (value === 0) {
            kelas = 'Sangat Rendah';
        }

        else if (value <= 0.25) {
            kelas = 'Rendah';
        }

        else if (value <= 0.5) {
            kelas = 'Menengah';
        }

        else if (value <= 0.75) {
            kelas = 'Tinggi';
        }

        else if (value <= 1) {
            kelas = 'Sangat Tinggi';
        }

        return `
            <b>Nilai piksel:</b> ${value}<br>
            <b>Kelas kerentanan:</b> ${kelas}<br>
        `;

    }


    // KEMIRINGAN LERENG
    if (layerName === 'Kemiringan Lereng') {

        let kelas = '';

        if (value <= 2) {
            kelas = 'Datar';
        }

        else if (value <= 7) {
            kelas = 'Landai';
        }

        else if (value <= 15) {
            kelas = 'Agak Curam';
        }

        else if (value <= 30) {
            kelas = 'Curam';
        }

        else if (value <= 70) {
            kelas = 'Sangat Curam';
        }

        else {
            kelas = 'Terjal';
        }

        return `
            <b>Nilai kemiringan:</b> ${value.toFixed(2)}°<br>
            <b>Kelas kemiringan:</b> ${kelas}<br>
            <b>Satuan:</b> Derajat<br>
        `;

    }

    return '';

}
