"use strict"

/*============== Supporting Objects and Helper Function =================*/
        /*************************************************************/
        /* Below is a JSON object correlating States with State Code */
        /*************************************************************/
        var StateNumber = Object.freeze({
            'Alabama': "01",
            'Alaska': "02",
            'Arizona': "04",
            'Arkansas': "05",
            'California': "06",
            'Colorado': "08",
            'Connecticut': "09",
            'Delaware': "10",
            'District Of Columbia': "11",
            'Florida': "12",
            'Georgia': "13",
            'Hawaii': "15",
            'Idaho': "16",
            'Illinois': "17",
            'Indiana': "18",
            'Iowa': "19",
            'Kansas': "20",
            'Kentucky': "21",
            'Louisiana': "22",
            'Maine': "23",
            'Maryland': "24",
            'Massachusetts': "25",
            'Michigan': "26",
            'Minnesota': "27",
            'Mississippi': "28",
            'Missouri': "29",
            'Montana': "30",
            'Nebraska': "31",
            'Nevada': "32",
            'New Hampshire': "33",
            'New Jersey': "34",
            'New Mexico': "35",
            'New York': "36",
            'North Carolina': "37",
            'North Dakota': "38",
            'Ohio': "39",
            'Oklahoma': "40",
            'Oregon': "41",
            'Pennsylvania': "42",
            'Puerto Rico': "72",
            'Rhode Island': "44",
            'South Carolina': "45",
            'South Dakota': "46",
            'Tennessee': "47",
            'Texas': "48",
            'Utah': "49",
            'Vermont': "50",
            'Virginia': "51",
            'Virgin Islands USA': "78",
            'Washington': "53",
            'West Virginia': "54",
            'Wisconsin': "55",
            'Wyoming': "56",
            'NoState': "99"
        });

        /**
         * Searches for a key or value in a JSON object.
         * @param {string} search - The value to search for.
         * @param {object} [JSON_array=StateNumber] - The JSON object to search in.
         * @param {boolean} [Reverse=false] - If true, it searches for the key and returns the value. Otherwise, it searches for the value and returns the key.
         * @returns {*} - The found key or value, or undefined if not found.
         */
        /***********************************************************/
        /* Below function searches an object trying to Match a key */
        /***********************************************************/
        function SearchKeyValue (search, JSON_array = StateNumber, Reverse = false) {
            let Keys = Object.keys(JSON_array);
            for (let i=0; i < Keys.length; i++) {
                if( !Reverse && JSON_array[Keys[i]] === search) return (Keys[i]);
                if( Reverse && Keys[i] === search) return JSON_array[Keys[i]];
            }
        }

        /**
         * Returns the state name for a given zip code.
         * @param {string} ZipcodeString - The zip code to look up.
         * @returns {string} - The name of the state.
         */
        /********************************************************/
        /* Below function takes a Zipcode as a String, after an */
        /* arduous lookup returns the associate State's Name    */
        /********************************************************/
        function ZipCodeToStateName(ZipcodeString) {
            let Zipcode = parseInt(ZipcodeString);
            let first   = ZipcodeString.split('')[0];
            let result  = "";
            switch(first) {
                case '0':
                    switch(true) {
                        case (Zipcode >= 601 && Zipcode <= 789 ||
                            Zipcode >= 901 && Zipcode <= 988):
                            result = 'Puerto Rico';
                            break;
                        case (Zipcode >= 801 && Zipcode <= 805 ||
                            Zipcode >= 820 && Zipcode <=824 ||
                            Zipcode >= 830 && Zipcode <=831 ||
                            Zipcode >= 840 && Zipcode <=841 ||
                            Zipcode >= 850 && Zipcode <=851):
                            result = 'Virgin Islands USA';
                            break;
                        case (Zipcode >= 1001 && Zipcode <= 2799 ||
                            Zipcode >= 5501 && Zipcode <= 5599):
                            result = 'Massachusetts';
                            break;
                        case (Zipcode >= 2801 && Zipcode <= 2999):
                            result = 'Rhode Island';
                            break;                                    
                        case (Zipcode >= 3001 && Zipcode <= 3899):
                            result = 'New Hampshire';
                            break;                                    
                        case (Zipcode >= 3901 && Zipcode <= 4992):
                            result = 'Maine';
                            break;
                        case (Zipcode >= 5001 && Zipcode <= 5499 ||
                            Zipcode >= 5601 && Zipcode <= 5999):
                            result = 'Vermont';
                            break;
                        case (Zipcode >= 6001 && Zipcode <= 6389 ||
                            Zipcode >= 6391 && Zipcode <= 6999):
                            result = 'Connecticut';
                            break;
                        case (Zipcode >= 7001 && Zipcode <= 8999):
                            result = 'New Jersey';
                            break;                                                                   
                        default:
                            break;
                    };
                    break;
                case '1':
                    switch(true) {
                        case (Zipcode >= 10001 && Zipcode <= 14975):
                            result = 'New York';
                            break;
                        case (Zipcode >= 15001 && Zipcode <= 19699):
                            result = 'Pennsylvania';
                            break;                                    
                        case (Zipcode >= 19701 && Zipcode <= 19980):
                            result = 'Delaware';
                            break;
                        default:
                            break;
                    };
                    break;
                case '2':
                    switch(true) {
                        case (Zipcode >= 20001 && Zipcode <= 20099 ||
                            Zipcode >= 20201 && Zipcode <= 20587 ||
                            Zipcode >= 20589 && Zipcode <= 20597 ||
                            Zipcode == 20599):
                            result = 'District Of Columbia';
                            break;
                        case (Zipcode == 20588 ||
                            Zipcode >= 20601 && Zipcode <= 21299 ||
                            Zipcode >= 21401 && Zipcode <= 21999):
                            result = 'Maryland';
                            break;
                        case (Zipcode >= 20101 && Zipcode <= 20598 ||
                            Zipcode >= 22001 && Zipcode <= 24699):
                            result = 'Virginia';
                            break;
                        case (Zipcode >= 24701 && Zipcode <= 26899):
                            result = 'West Virginia';
                            break;
                        case (Zipcode >= 27001 && Zipcode <= 28999):
                            result = 'North Carolina';
                            break;                                        
                        case (Zipcode >= 29001 && Zipcode <= 29999):
                            result = 'South Carolina';
                            break;                                                                                                 
                        default:
                            break;
                    };
                    break;
                case '3':
                    switch(true) {
                        case (Zipcode >= 30001 && Zipcode <= 31999 ||
                            Zipcode >= 39801 && Zipcode <= 39999):
                            result = 'Georgia';
                            break;
                        case (Zipcode >= 32001 && Zipcode <= 33999 ||
                            Zipcode >= 34101 && Zipcode <= 34199 ||
                            Zipcode >= 34201 && Zipcode <= 34299 ||
                            Zipcode >= 34401 && Zipcode <= 34499 ||
                            Zipcode >= 34601 && Zipcode <= 34699 ||
                            Zipcode >= 34701 && Zipcode <= 34799 ||
                            Zipcode >= 34901 && Zipcode <= 34999):
                            result = 'Florida';
                            break;
                        case (Zipcode >= 35004 && Zipcode <= 35299 || Zipcode >= 35401 && Zipcode <= 36925):
                            result = 'Alabama';
                            break;
                        case (Zipcode >= 37001 && Zipcode <= 38599):
                            result = 'Tennessee';
                            break;                                    
                        case (Zipcode >= 38601 && Zipcode <= 39799):
                            result = 'Mississippi';
                            break;
                        default:
                            break;
                    };
                    break;
                case '4':
                    switch(true) {
                        case (Zipcode >= 40001 && Zipcode <= 41899 ||
                            Zipcode >= 42001 && Zipcode <= 42799):
                            result = 'Kentucky';
                        break;
                        case (Zipcode >= 43001 && Zipcode <= 45999):
                            result = 'Ohio';
                            break;                                        
                        case (Zipcode >= 46001 && Zipcode <= 47999):
                            result =  'Indiana';
                            break;
                        case (Zipcode >= 48001 && Zipcode <= 49999):
                            result = 'Michigan';
                            break;
                        default:
                            break;
                    };
                    break;
                case '5':
                    switch(true) {
                        case (Zipcode >= 50001 && Zipcode <= 51699 ||
                            Zipcode >= 52001 && Zipcode <= 52899):
                            result = 'Iowa';
                            break;
                        case (Zipcode >= 53001 && Zipcode <= 53299 ||
                            Zipcode >= 53401 && Zipcode <= 53599 ||
                            Zipcode >= 53701 && Zipcode <= 54999):
                            result = 'Wisconsin';
                            break;
                        case (Zipcode >= 55001 && Zipcode <= 55199 ||
                            Zipcode >= 55301 && Zipcode <= 56799):
                            result = 'Minnesota';
                            break;
                        case (Zipcode >= 56901 && Zipcode <= 56999 ):
                            result = 'District Of Columbia';
                            break;
                        case (Zipcode >= 57001 && Zipcode <= 57799):
                            result = 'South Dakota';
                            break;                                    
                        case (Zipcode >= 58001 && Zipcode <= 58899):
                            result = 'North Dakota';
                            break;                                                            
                        case (Zipcode >= 59001 && Zipcode <= 59999):
                            result = 'Montana';
                            break;                
                        default:
                            break;
                    };
                    break;
                case '6':
                    switch(true) {
                        case (Zipcode >= 60001 && Zipcode <= 62099 ||
                            Zipcode >= 62201 && Zipcode <= 62999):
                            result = 'Illinois';
                            break;
                        case (Zipcode >= 63001 && Zipcode <= 63199 ||
                            Zipcode >= 63301 && Zipcode <= 64199 ||
                            Zipcode >= 64401 && Zipcode <= 65899):
                            result = 'Missouri';
                            break;
                        case (Zipcode >= 66001 && Zipcode <= 66299 ||
                            Zipcode >= 66401 && Zipcode <= 67999):
                            result = 'Kansas';
                            break;
                        case (Zipcode >= 68001 && Zipcode <= 68199 ||
                            Zipcode >= 68301 && Zipcode <= 69399):
                            result = 'Nebraska';
                            break;
                        default:
                            break;
                    };
                    break;
                case '7':
                    switch(true) {
                        case (Zipcode >= 70001 && Zipcode <= 70199 ||
                            Zipcode >= 70301 && Zipcode <= 70899 ||
                            Zipcode >= 71001 && Zipcode <= 71499):
                            result = 'Louisiana';
                            break;
                        case (Zipcode >= 71601 && Zipcode <= 72999):
                            result = 'Arkansas';
                            break;
                        case (Zipcode >= 73001 && Zipcode <= 73199 ||
                            Zipcode >= 73401 && Zipcode <= 73959 ||
                            Zipcode >= 73961 && Zipcode <= 74199 ||
                            Zipcode >= 74301 && Zipcode <= 74999):
                            result = 'Oklahoma';
                            break;                   
                        case (Zipcode == 73301 || Zipcode == 73344 || Zipcode == 73960 ||
                            Zipcode >= 75001 && Zipcode <= 75507 ||
                            Zipcode >= 75550 && Zipcode <= 79999 ||
                            Zipcode >= 88510 && Zipcode <= 88599):
                            result = 'Texas';
                            break;
                        default:
                            break;
                    };
                    break;
                case '8':
                    switch(true) {
                        case (Zipcode >= 80001 && Zipcode <= 81699):
                            result = 'Colorado';
                            break;
                        case (Zipcode >= 82001 && Zipcode <= 83199 ||
                            Zipcode == 83414):
                            result = 'Wyoming';
                            break;                                    
                        case (Zipcode >= 83201 && Zipcode <= 83413 ||
                            Zipcode >= 83415 && Zipcode <= 83899):
                            result = 'Idaho';
                            break;
                        case (Zipcode >= 84001 && Zipcode <= 84799):
                            result = 'Utah';
                            break;
                        case (Zipcode >= 85001 && Zipcode <= 85399 ||
                            Zipcode >= 85501 && Zipcode <= 85799 ||
                            Zipcode >= 85901 && Zipcode <= 86099 ||
                            Zipcode >= 86301 && Zipcode <= 86599):
                            result = 'Arizona';
                            break;
                        case (Zipcode >= 87001 && Zipcode <= 88441):
                            result = 'New Mexico';
                            break;                                       
                        case (Zipcode >= 88901 && Zipcode <= 89199 ||
                            Zipcode >= 89301 && Zipcode <= 89599 ||
                            Zipcode >= 89701 && Zipcode <= 89899):
                            result = 'Nevada';
                            break;
                        default:
                            break;
                    };
                    break;
                case '9':
                    switch(true) {
                        case (Zipcode >= 90001 && Zipcode <= 90899 ||
                            Zipcode >= 91001 && Zipcode <= 92899 ||
                            Zipcode >= 93001 && Zipcode <= 96199):
                            result = 'California';
                            break;
                        case (Zipcode >= 96701 && Zipcode <= 96798 ||
                            Zipcode >= 96801 && Zipcode <= 96899):
                            result = 'Hawaii';
                            break;
                        case (Zipcode >= 97001 && Zipcode <= 97999):
                            result = 'Oregon';
                            break;                                    
                        case (Zipcode >= 98001 && Zipcode <= 98699 ||
                            Zipcode >= 98801 && Zipcode <= 99499):
                            result = 'Washington';
                            break;
                        case (Zipcode >= 99501 && Zipcode <= 99950):
                            result = 'Alaska';
                            break;
            
                        default:
                            break;
                    };
                    break;
                default:
                    break;                                        
            };

            return result;
        }

        /**
         * Enables the zip code outline selection in the context menu.
         */
        function EnableZipCodeOutlineSelect() {
            gVars.map.contextmenu.setDisabled(5, false);
        }

/*===================== Main called Functions =====================*/
        /**
         * Loads the US states GeoJSON outline from a file and adds it to the map.
         * @param {string} filepath - The path to the GeoJSON file.
         * @returns {Promise<void>}
         */
        /***********************************************/
        /* Function to load US State's GEOJSON outline */
        /***********************************************/
        async function Create_US_StatesOutline(filepath) {

            let response    = await fetch( filepath, {
                                                    Method: "GET",
                                                    Headers: {
                                                        "Content-type": "application/text;charset=UTF-8"
                                                    }
                                                  });
            let data        = await response.json();
            let hoverTimeST = 0;

            const setStyle = (feature) => {
                return {
                    color: 'black', //fixed bluish color
                    fillColor: 'black', //fixed bluish color
                    fillOpacity: 0.0,
                    opacity: 0.6, 
                    weight: 2
                };
            };

            const HighLightFeature = (e) => {
                clearTimeout(hoverTimeST);
                hoverTimeST = 0;
                let layer     = e.target;
                let ZLevel    = gVars.map.getZoom();
                let ZinThres  = gVars.TriSliderCtrlVals.ThresholdStateAndCounty;
                let ZoutThres = 1;
                let tooltiptext = `<b>${layer.feature.properties.name}</b>`;
                layer.bindTooltip(tooltiptext , { interactive: false, direction: 'auto'}).openTooltip();
                if( (ZLevel <= ZinThres) === true && (ZLevel >= ZoutThres) === true ) {
                    layer.setStyle({
                        weight: 4,
                        color: 'Blue',
                        fillColor: 'darkgray',
                        dashArray: '-',
                        fillOpacity: 0.5
                    });
                    layer.on('click', zoomToFeature, this);
                } else {
                    layer.off('click', this);
                    layer.unbindTooltip();
                }
            
                if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
                    if( (ZLevel <= ZinThres) === true && (ZLevel >= ZoutThres) === true ) 
                        layer.bringToFront();
                    else
                        layer.bringToBack();
                }
            };
            
            const ResetHighLight = (e) => {
                clearTimeout(hoverTimeST);
                hoverTimeST = 0;
                let layer       = e.target;
                layer.setStyle({
                    fillColor: 'black',
                    color: 'black',
                    fillOpacity: 0.0,
                    opacity: 0.6,
                    weight: 2
                    });
            };

            /*********************************************/
            /* When a hightlighted features get clicked, */
            /* this function zooms in to its bounds      */
            /*********************************************/
            const HoverDuration4ST = (e) => {
                if(hoverTimeST === 0)
                    hoverTimeST = setTimeout(()=>{HighLightFeature(e);}, 380);
            };

            function zoomToFeature(e) {
                let layer     = e.target,
                    map       = gVars.map,
                    ZLevel    = map.getZoom(),
                    ZinThres  = gVars.TriSliderCtrlVals.ThresholdStateAndCounty,
                    ZoutThres = 1,
                    StateNo   = StateNumber[e.target.feature.properties.name];

                if( (ZLevel <= ZinThres) === true && (ZLevel >= ZoutThres) === true ) {
                    // Update to State selected
                    gVars.SetupDialog2.state = SearchKeyValue(StateNo);
                    selectStateChangeHandler();
                    ResetHighLight(e);
                    setTimeout(()=>{
                        gVars.map.spin(false);
                        layer.bringToBack(); 
                    }, 180);
                }
            }       

            /* ===> Animate some features but only when zoomed out <=== */
            const onEachFeature = (feature, layer) => {
                layer.on({
                    mouseover: HoverDuration4ST,
                    mouseout: ResetHighLight
                });
                layer.on('click', zoomToFeature);
            }

            // gVars.US_States = data;

            /* Create GEOJson Layer and display it */
            let geoJsonObject = L.geoJson( Object.freeze(data), { onEachFeature: onEachFeature, style: setStyle });
            // .bringToBack()
            // geoJsonObject.options["type"] = 'StateBorders';
            // console.debug(geoJsonObject);
            gVars.geoJSON_Shapes.US_States_Boundaries.push( geoJsonObject );

            return true;
        }

        /**
         * Loads the county GeoJSON outlines for a given state from a file and adds them to the map.
         * @param {string} dirpath - The path to the directory containing the GeoJSON files.
         * @param {string} STATE - The name of the state.
         * @returns {Promise<void>}
         */
        /********************************************************/
        /* Function to load this states County GEOJSON outlines */
        /********************************************************/
        async function Create_County_Lines(dirpath, STATE) {
            try {
                const filepath = dirpath + "US_StateCounty_Boundries_" + STATE + '.json';
                let response = await fetch( filepath, {
                                                        Method: "GET",
                                                        Headers: {
                                                            "Content-type": "application/text; charset=UTF-8"
                                                        }
                                                    });
                let data = await response.json();
                let hoverTimeCO = 0;
            
                const setStyle = (feature) => {
                    var countyColorOBJ = [];
                    // is County Area Colorization selected ?
                    if(gVars.CountySettings === "CCSA") {
                        // For each Diocese County
                        if (gVars.FileProc.DioceseCounties) {
                            gVars.FileProc.DioceseCounties.forEach((County)=>{
                                // matching Diocese County to current County feature layer
                                if( feature.properties.NAME.localeCompare(County) === 0 ) {
                                    // if matches State and County filter from "gVars.gMarkerVars.CountyColors" object teh color to use.
                                    countyColorOBJ = (gVars.gMarkerVars.CountyColors).filter((colorCountyObj) => (colorCountyObj.State.localeCompare(gVars.SetupDialog2.state) === 0 && feature.properties.NAME.localeCompare(colorCountyObj.County) === 0)  ? true : false);
                                    if( countyColorOBJ.length > 0 ) console.debug(`County=${County} is assigned Color=${countyColorOBJ[0].Color}`);
                                }
                            });
                        }                  
                    }
                    
                    return {
                        fillColor: ( countyColorOBJ.length > 0 ) ? countyColorOBJ[0].Color : 'transparent', //fixed bluish color,
                        color: '#666', //'#3388ff'
                        opacity: 0.6,
                        fillOpacity: 0.3,
                        weight: 2
                    };
                };

                const HighLightFeature = (e) => {
                    let layer       = e.target;
                    let ZLevel      = gVars.map.getZoom();
                    let C_ZinThres  = gVars.TriSliderCtrlVals.ThresholdCountyAndZipcode;
                    let S_ZinThres  = gVars.TriSliderCtrlVals.ThresholdStateAndCounty;
                    clearTimeout(hoverTimeCO);
                    hoverTimeCO = 0;
                    if( (ZLevel <= C_ZinThres) === true && (ZLevel > S_ZinThres) === true ) {
                        layer.setStyle({
                            weight: 4,
                            color: "Green",
                            opacity: 1.0,
                            fillColor: "darkgray",
                            fillOpacity: 0.4
                        });
                        let tooltiptext = `<b>${layer.feature.properties.NAME}</b>`;
                        layer.bindTooltip(tooltiptext, {interactive: false, direction: 'top'}).openTooltip();
                    } else {
                        layer.unbindTooltip();
                        ResetHighLight(e);
                    }

                    if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
                        if( (ZLevel <= C_ZinThres) === true && (ZLevel > S_ZinThres) === true )
                            layer.bringToFront();
                        else
                            layer.bringToBack();
                    }
                };

                const ResetHighLight = (e) => {
                    clearTimeout(hoverTimeCO);
                    hoverTimeCO = 0;
                    let layer       = e.target;
                    // Lookup matching County for the Color to use
                    var countyColorOBJ = [];
                    if(gVars.CountySettings === "CCSA") {
                        if (gVars.FileProc.DioceseCounties) {
                            gVars.FileProc.DioceseCounties.forEach((County)=>{
                                if( layer.feature.properties.NAME.localeCompare(County) === 0 ) 
                                    countyColorOBJ = (gVars.gMarkerVars.CountyColors).filter((colorCountyObj) => (colorCountyObj.State.localeCompare(gVars.SetupDialog2.state) === 0 && layer.feature.properties.NAME.localeCompare(colorCountyObj.County) === 0)  ? true : false);
                            });
                        }
                    }

                    layer.setStyle({
                        fillColor: ( countyColorOBJ.length !== 0 ) ? countyColorOBJ[0].Color : 'transparent', //fixed bluish color,
                        fillOpacity: 0.3,
                        color: '#666',
                        opacity: 0.6, 
                        weight: 2 
                    });
                };

                /*********************************************/
                /* When a hightlighted features get clicked, */
                /* this function zooms in to its bounds      */
                /*********************************************/
                const zoomToFeature = (e) => {
                    const map       = gVars.map;
                    let ZLevel      = gVars.map.getZoom();
                    let C_ZinThres  = gVars.TriSliderCtrlVals.ThresholdCountyAndZipcode;
                    let S_ZinThres  = gVars.TriSliderCtrlVals.ThresholdStateAndCounty;
                    if( (ZLevel <= C_ZinThres) === true && (ZLevel > S_ZinThres) === true ) {
                        map.spin(true);
                        map.fitBounds(e.target.getBounds());
                        ResetHighLight(e);
                        setTimeout(() => { // allow time for fitBounds() to work.
                            map.spin(false);
                            e.target.bringToBack(); 
                        },180);
                    }          
                };

                const HoverDuration4CO = (e) => {
                    if(hoverTimeCO === 0)
                        hoverTimeCO = setTimeout(()=>{HighLightFeature(e);}, 380);
                };

                const onEachFeature = (feature, layer) => {
                    layer.on({
                        mouseover: HoverDuration4CO,
                        mouseout: ResetHighLight
                    });
                    layer.on('click', zoomToFeature);
                };
                let geoJsonObject = L.geoJson( Object.freeze(data), { onEachFeature: onEachFeature, style: setStyle }).bringToBack();
                geoJsonObject.options["type"] = 'CountyBorders';
                gVars.geoJSON_Shapes.US_County_Boundaries.push( geoJsonObject );     
            } catch(error) {
                console.error(error);
            }
            return true;           
        }

        /**
         * Loads the zip code GeoJSON outlines for a given state from a file and adds them to the map.
         * @param {string} dirpath - The path to the directory containing the GeoJSON files.
         * @param {string} STATE - The name of the state.
         * @returns {Promise<void>}
         */
        /************************************************/
        /* Function to load US Zipcode GEOJSON outlines */
        /************************************************/
        async function Create_ZipCode_Lines(dirpath, STATE) {
            try {
                // console.debug('Create_ZipCode_Lines(dirpath, STATE)');

                gVars.map.spin(true);

                gVars.gMarkerVars.ZipcodeLabels = new Array();
                const filepath = dirpath + "US_Zipcode_Boundaries_" + STATE + '.json';

                let response = await fetch( filepath, {
                                                        Method: "GET",
                                                        Headers: {"Content-type": "application/text;charset=UTF-8"}
                                                    });
                let data = await response.json();
                    
                const setStyle = (feature) => {
                    const Compares = 0;
                    let Zip = [], thisZipcode, currentZipcode;
                    // get me an array of all zipcode colors matching the current Zipcode (i.e Only one zipcode item should match).
                    if(gVars.ZipcodeSettings === "CCSA") {
                        Zip = gVars.gMarkerVars.ZipcodeColors.filter((item) => {
                                thisZipcode = item.Zip;
                                while(thisZipcode.split('').length < 5) { thisZipcode = '0'+ thisZipcode; };
                                currentZipcode = feature.properties.ZCTA5CE10;
                                while(currentZipcode.split('').length < 5) { currentZipcode = '0'+ currentZipcode; };                        
                                return (currentZipcode === thisZipcode) ? true : false;
                            });
                    }
                    return {
                        fillColor: ( Zip.length != 0 ) ? Zip[0].Color : 'transparent',
                        color: 'black', //fixed bluish color,
                        fillOpacity: 0.3,
                        opacity: 0.6,
                        weight: 2
                    }
                };

                let fillColor;
                const HighLightFeature = (e) => {
                    var layer       = e.target;
                    let C_ZinThres  = gVars.TriSliderCtrlVals.ThresholdCountyAndZipcode;
                    let ZLevel      = gVars.map.getZoom();
                    let Z_ZinThres  = gVars.TriSliderCtrlVals.ThresholdCutoff;

                    let tooltiptext = `<b>ZipCode<br>${layer.feature.properties.ZCTA5CE10}</b>`;
                    fillColor = (gVars.ZipcodeSettings === "CCSA") ? layer.options.fillColor : 'transparent';
                    if(  ZLevel <= Z_ZinThres && ZLevel > C_ZinThres ) {
                        if(gVars.ZipcodeSettings === "CCSA") {
                            layer.setStyle({
                                weight: 4,
                                color: "Black",
                                opacity: 1,
                                fillColor: fillColor,
                                fillOpacity: 0.3
                            });
                        }
                        else {
                            layer.setStyle({
                                weight: 4,
                                color: '#ffa500',
                                opacity: 1,
                                fillColor: "darkgray",
                                fillOpacity: 0.3
                            });
                            layer.bindTooltip(tooltiptext, {interactive: false, direction: 'auto'}).openTooltip();
                        }
                    } else {
                        layer.unbindTooltip();
                    }
                
                    if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
                        if((ZLevel <= Z_ZinThres) === true && (ZLevel > C_ZinThres) === true)
                            layer.bringToFront();
                        else
                            layer.bringToBack();
                    }
                };
                
                const ResetHighLight = (e) => {
                    var layer = e.target;
                    fillColor = (gVars.ZipcodeSettings === "CCSA") ? layer.options.fillColor : 'transparent';
                    layer.setStyle({
                        weight: 2,
                        color: 'black',
                        opacity: 0.3, 
                        fillColor: fillColor,
                        fillOpacity: 0.3
                    });
                    layer.unbindTooltip();
                };

                const zoomToFeature = (e) => {
                    let layer       = e.target,
                        C_ZinThres  = gVars.TriSliderCtrlVals.ThresholdCountyAndZipcode,
                        ZLevel      = gVars.map.getZoom(),
                        Z_ZinThres  = gVars.TriSliderCtrlVals.ThresholdCutoff;

                    if( (ZLevel <= Z_ZinThres) === true && (ZLevel > C_ZinThres) === true ) {
                        gVars.map.fitBounds(layer.getBounds());
                        setTimeout(() => { 
                            ResetHighLight(e);
                            map.spin(false);
                            layer.bringToBack(); 
                        },2000);
                    }
                } 
                
                const onEachFeature = (feature, layer) => {
                    if(layer.options.fillColor !== "transparent")
                    {
                        gVars.gMarkerVars.ZipcodeLabels.push(
                            L.marker(layer.getBounds().getCenter(), {
                                icon: L.divIcon({
                                    className: 'leaflet-label',
                                    html: feature.properties.ZCTA5CE10,
                                    iconSize: [40, 20]
                                })
                            })
                        );
                    }
                    layer.on({
                        mouseover: HighLightFeature,
                        mouseout: ResetHighLight
                    });
                    layer.on('click', zoomToFeature);
                };

                let geoJsonObject = L.geoJson(data, { onEachFeature: onEachFeature, style: setStyle });
                geoJsonObject.options["type"] = "ZipcodeBorders";
                gVars.geoJSON_Shapes.US_Zipcode_Boundaries.push( geoJsonObject );

                toggle_GEOLayer( gVars.gMarkerVars.ZipcodeLabels, false);

                gVars.map.spin(false);
            } catch(error) {
                console.error(error);
            }
            return true;
        }

        /**
         * Creates a lookup map of zip codes to their corresponding lat/lng and other information from a CSV file.
         * @param {string} filepath - The path to the CSV file.
         * @returns {Promise<void>}
         */
        /**********************************************************************/
        /* Function to translate Zip_code_database.csv file zipcode locations */
        /**********************************************************************/
        async function Create_Zipcode_Lookup(filepath) {
            let response = await fetch( filepath, {
                                                    Method: "GET",
                                                    Headers: {
                                                              "Content-type": "application/text;charset=UTF-8",
                                                              "Content-Encoding": "gzip"
                                                             }
                                                    }
                                      ),
                data = await response.text();
            /******************************************************/
            var ZipcodeData = new Map(), lines = data.split('\r\n');                
            lines.shift();          // remove headings row
            // for(let i = 0; i < 10; i++){
            //     let columns = (lines != null && lines.length > 0) ? lines[i].split(',') : [];
            //     console.debug(columns);
            // }
            lines.forEach(line => { //get each line one at a time
                let columns = (line != null && line.length > 0) ? line.split(',') : [];
                if(columns.length > 13) {
                    columns.map((column, index, Marray) => { 
                        let RegXSP = new RegExp(/[a-z,0-9]*\s.[a-z,0-9]*/ig);
                        Marray[index] = (RegXSP.test(column) === true) ? column : column.replace(/(\")/g,'');
                    }); 

                    let zipcode = columns[0],
                        city    = 3,
                        lng     = columns.length-2,
                        lat     = columns.length-3,
                        county  = columns.length-8,
                        state   = columns.length-9,
                        entry   = {
                                    selText: `${zipcode} - ${columns[city]},${columns[state]} ${columns[county]}`,
                                    latlng: {
                                                lat: columns[lat],
                                                lng: columns[lng]
                                            }
                                  };
                    // console.debug(zipcode.toString());
                    // console.debug(entry.selText);

                    ZipcodeData.set(zipcode.toString(), entry);
                }
            });
            gVars.geoJSON_Shapes.US_ZipcodeMapLookup = new Map(ZipcodeData);
            if(gVars.debugMode === true) {
                for(var [key, value] of ZipcodeData.entries()) {
                    let searchVal = "33136";
                    if(key.includes(searchVal)) 
                        console.debug(`Found ${searchVal}`);
                    else
                        console.debug('No Find Zipcode');
                }
            }
            ZipcodeData.clear(); ZipcodeData = undefined;
	    return;
        }

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        SearchKeyValue,
        ZipCodeToStateName
    };
}