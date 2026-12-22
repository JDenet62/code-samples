/*
 * @Author: John.Doucette 
 * @Date: 2022-01-21 11:31:40 
 * @Last Modified by: John Doucette
 * @Last Modified time: 2025-09-17 16:51:45
 */

//Strict mode states that all code must be executed in strict mode 
"use strict"

/**
 * Adds a route layer to the map and optionally saves it in gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap.
 * @param {L.Layer} route - The Leaflet layer to add.
 * @param {boolean} [save=true] - If true, save the route to gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap.
 */
function addRouteToMap(route, save = true) {
    gVars.IconCtrlVars.iconBoxBtn4.routesLayerGroup.addLayer(route);
    if(save) saveRoute(route);
}

/**
 * Removes a route layer from FeatureGroup and gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap.
 * @param {L.Layer} route - The Leaflet layer to remove.
 */
function removeRouteFromMap(route) {
    if (route && gVars.IconCtrlVars.iconBoxBtn4.routesLayerGroup)
    {
        // Remove the drvmap from the FeatureGroup
        gVars.map.hasLayer(route) &&
        gVars.map.removeLayer(route);
        // Remove the route from the FeatureGroup
        gVars.IconCtrlVars.iconBoxBtn4.routesLayerGroup.hasLayer(route) &&
        gVars.IconCtrlVars.iconBoxBtn4.routesLayerGroup.removeLayer(route);
        // Remove the GeoJSON entry with the same id
        gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap.delete(String(route.options.no));
    }
}

/**
 * Clears all route layers from the FeatureGroup and gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap.
 */
function clearAllRoutes() {
    // Clear all routes from the FeatureGroup
    gVars.IconCtrlVars.iconBoxBtn4.routesLayerGroup.clearLayers();
    // Clear all GeoJSON route entries
    if(gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap.size > 0 ) gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap.clear();
}

// --- Utility Functions ---

/**
 * Gets the unique Layer ID for a route, using properties.no or Leaflet stamp fallback.
 * @param {L.Layer} route - The Leaflet route layer.
 * @returns {number|string} - The ID reference for the layer.
 */
function getRouteLayerId(route) {
    // Always use the stored _routeId if present, else L.stamp
    return (route.options && route.options.no) ? route.options.no : L.stamp(route);
}

/**
 * Generates a route between two latlngs using Geoapify routing API, styles it, and adds to the map.
 * Avoids highways/tolls as selected using checkboxes in HTML.
 * @param {L.LatLng} obj1 - Start latlng {lat, lng}.
 * @param {L.LatLng} obj2 - End latlng {lat, lng}.
 * @param {object} CustomColor - Object with Color and FillColor for route styling.
 * @param {string} API_token - Geoapify API key.
 */
function findRoute(obj1, obj2, CustomColor, API_token) {
    let setStyle;
    if (typeof CustomColor === 'object' &&
        CustomColor.Color !== 'undefined' &&
        CustomColor.Color !== null &&
        CustomColor.FillColor !== 'undefined' &&
        CustomColor.FillColor !== null
    ) {
        setStyle = {
            fillColor: CustomColor.FillColor,
            color: CustomColor.Color,
            fillOpacity: 0.2,
            opacity: 1,
            weight: 6
        };
    } else { setStyle = {}; alert('improper CustomColor object to color Route'); }

    const NoHwy = (document.querySelector('input#NoHwy')).checked;
    const NoTolls = (document.querySelector('input#NoTolls')).checked;
    var avoid = "ferries";
    if (NoHwy === undefined || NoTolls === undefined) alert("can't read Routing Checkbox option");
    else {
        if (NoHwy === true) avoid += "|highways";
        if (NoTolls === true) avoid += "|tolls";
    }

    if (typeof obj1 + typeof obj2 === "objectobject" &&
        typeof obj1.lat === 'number' &&
        typeof obj1.lng === 'number' &&
        typeof obj2.lat === 'number' &&
        typeof obj2.lng === 'number' &&
        API_token !== null
    ) {
        const url = 'https://api.geoapify.com/v1/routing?waypoints=' +
            `${obj1.lat},${obj1.lng}|${obj2.lat},${obj2.lng}&mode=truck&avoid=${avoid}&apiKey=${decryptData(API_token)}`;

        fetch(url)
            .then(response => response.json())
            .then(data => drawRoute(data, setStyle))
            .catch(err => alert(`This Error Occured calling for route\n${err}`));
    }
};

/**
 * Draws the route on the map using GeoJSON and the specified style.
 * Adds tooltip, driving instructions, and saves the layer.
 * @param {object} data - GeoJSON as returned from Geoapify route API.
 * @param {object} setStyle - Style object for L.geoJson.
 * @returns {void}
 */
function drawRoute(data, setStyle) {
    let minutes               = Math.round(data.features[0].properties.time / 60);
    let hours                 = (minutes > 60) ? Math.floor(minutes / 60) : 0;
    if (hours > 0) minutes   -= hours * 60;
    const miles               = Math.round(data.features[0].properties.distance / 1609.34);
    let myRenderer            = new L.SVG({ padding: 0.5 });
    const route               = L.geoJSON(data, { renderer: myRenderer, style: setStyle })
                                 .on('click', routeClickHandler)
                                 .bringToFront();
    const TooltipMessage      = (hours > 0) ? `<b>${hours} hrs ${minutes} min ${miles} miles</b>` : `<b>${minutes} min ${miles} miles</b>`;
    const ID                  = L.stamp(route);
    const Message             = TooltipMessage + "<br>ID: " + ID;
    route.options            = { type: "Route", setStyle : setStyle, bindTooltip : TooltipMessage, drivingIns : generateInstructions(data), no: ID };
    route.bindTooltip(Message);     
    addRouteToMap(route);
}

/**
 * Saves the route in gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap (map of key => JSON) and ensures it's added to the map.
 * @param {L.Layer} route - The Leaflet route layer to save.
 * @returns {boolean} - True if the route was saved successfully.
 */
function saveRoute(route) {
    if (route && gVars.IconCtrlVars.iconBoxBtn4.routesLayerGroup)
    {
        let routeAsGeoJSON = route.toGeoJSON();
        // Copy the info from the route to the GeoJSON for reconstruction later
        routeAsGeoJSON.features[0].properties.options = deepCopy(route.options);

        let key            = route.options.no;
        const entry        = {id: route.options.no, geojson: routeAsGeoJSON}; // bundle as obj
        gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap.set(String(key), JSON.stringify(entry));
        return gVars.map.hasLayer(gVars.IconCtrlVars.iconBoxBtn4.routesLayerGroup) ||
                 gVars.IconCtrlVars.iconBoxBtn4.routesLayerGroup.addTo(gVars.map);
    }        
}

/**
 * Generates HTML/text driving instructions for the route, and displays them in the sidebar.
 * Returns the generated instructions.
 * @param {object} data - The route GeoJSON from Geoapify.
 * @returns {string} - The directions as HTML.
 */
function generateInstructions(data) {
    const features = data.features;
    let instructions = "";
    features.forEach(feature => {
        let sidebar = gVars.Sidebar;
        let legs = feature.properties.legs;
        instructions = '<br><h2 style="text-align: center;">Driving Directions</h2>' +
            '_________________________________________________';
        legs.forEach(leg => {
            let minutes = Math.round(data.features[0].properties.time / 60);
            let hours = (minutes > 60) ? Math.floor(minutes / 60) : 0;
            if (hours > 0) minutes -= hours * 60;
            const miles = Math.round(data.features[0].properties.distance / 1609.34);
            if (hours > 0)
                instructions += `<h3 style="text-align:center;">The Total is ${hours} Hrs ${minutes} minutes ${miles} miles</h3><br>`;
            else
                instructions += `<h3 style="text-align:center;">The Total is ${minutes} minutes ${miles} miles</h3><br>`;
            let steps = leg.steps;
            let instrcount = 1;
            steps.forEach(step => {
                let units = step.distance;
                let time = step.time;
                let miles = (Math.round((units / 1609.34) * 100) / 100).toString() + ' miles ';
                let minutes = (Math.round((time / 60) * 100) / 100).toString() + " mins";
                instructions += '<h3>' + ((units !== 0) ? `${instrcount++}  ` : '*** ') + step.instruction.text +
                    ((units !== 0) ? `...<h5><em>` + miles + minutes + "</h5></em><br>" : " ***") +
                    "</h3>";
            })
        });
        sidebar.setContent(instructions);
        if (!gVars.contextMenu.BypassRouteInstructions)
            sidebar.show();
    });
    return instructions;
}

/**
 * Handles click event on a route to show directions/info in sidebar.
 * @param {L.MouseEvent} ev - Leaflet MouseEvent with reference to route.
 */
function routeClickHandler(ev) {
    if (gVars.MutuallyExclusive.iconBoxBtn8_Active) {
        gVars.IconCtrlVars.iconBoxBtn8.colorUpdateOnClick(ev);
    } else {
        let sidebar = gVars.Sidebar;
        let sectionText = ev.target.options.drivingIns;
        sidebar.setContent(sectionText);
        sidebar.show();
    }
}

/**
 * Restores all routes from a persisted Map/JSON, re-adding them and resetting options.
 * @param {Map<string, string>|object} Geo2Source - Map of GeoJSON strings or objects representing the routes.
 */
function restoreRoutes(Geo2Source) {
    if(Geo2Source === undefined) return;
    if (Geo2Source instanceof Map) {
        gVars.IconCtrlVars.iconBoxBtn4.routesLayerGroup.clearLayers();
        gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap = Geo2Source;    
    }else {
        console.debug("Geo2Source is not a Map");
        return;
    }
    let reconstructRoute = (routeInGeoJSON)=>{
        const options               = (routeInGeoJSON.features.length > 0) ? routeInGeoJSON.features[0].properties.options :
                                                                             routeInGeoJSON.features.properties.options;
        const drivingIns           = options.drivingIns;
        const setStyle             = options.setStyle;
        const route                = L.geoJSON(routeInGeoJSON.features[0].geometry, { style: setStyle })
                                      .on('click', routeClickHandler)
                                      .bringToFront();
        const TooltipMessage       = options.bindTooltip;
        const ID                   = (options.no) ? options.no : L.stamp(route);
        const Message              = TooltipMessage + "<br>ID: " + ID;
        route.options             = { type : "Route", setStyle : setStyle, bindTooltip : TooltipMessage, drivingIns : drivingIns, no: ID };
        route.bindTooltip(Message);
        addRouteToMap(route, false);
        return route;
    };
    if(gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap.size > 0) {
        gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap.forEach((routeAsGeoJSON)=>{
            let route;
            if(routeAsGeoJSON) {
                let indexof      = routeAsGeoJSON.indexOf("geojson");
                let GJSONroute   = isJSON_stringified(routeAsGeoJSON) ? JSON.parse(routeAsGeoJSON) : routeAsGeoJSON;
                if(indexof > 0) route = isJSON_stringified(GJSONroute.geojson) ? JSON.parse((GJSONroute.geojson)) : GJSONroute.geojson; 
                else route       = GJSONroute;
                reconstructRoute(route);
            }
        });
    }
}

/**
 * Clears all routes from both the FeatureGroup and gVars.IconCtrlVars.iconBoxBtn4.routesGeoJsonHashMap.
 * @param {L.FeatureGroup} fGrp - The FeatureGroup to clear.
 */
function deleteAllRoutes(fGrp) {
    fGrp.eachLayer(route => removeRouteFromMap(route));
    clearAllRoutes();
}
