'use strict';

//require('dotenv').config()
require('dotenv').config({path:'smartsigntools.env'})

const jwt = require("jsonwebtoken");
const VerifyToken = require('./VerifyToken');
const VerifyAdmin = require('./VerifyAdmin');
const express = require("express");
const bodyParser = require("body-parser");
const cors = require('cors')
const fs = require("fs");
const fsp = require("fs").promises;
const path = require('path');
const eventController = require('./eventControllers');
const fileUpload = require('express-fileupload');
const { randomUUID } = require('crypto');
const cookieParser = require("cookie-parser");
const sharp = require("sharp");
const RssParser = require('rss-parser');

const app = express();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

app.use(fileUpload({
    limits: { fileSize: 2 * 1024 * 1024 },
    abortOnLimit: true
}));

app.use(cookieParser());

const socketIo = require("socket.io");
const { controllers } = require('chart.js');

app.set("view engine", "ejs");

app.use(process.env.APP_PATH, express.static(path.join(__dirname, "public")));

app.use(cors({ origin: '*' }));

const apiRoutes = express.Router();

apiRoutes.get("/", async function (req, res, next) {
    try {
        let verify = await VerifyAdmin(req, res, next)
        eventController.readEventsPaginated
    } catch(err) {
        res.render('login', {logindata: {"status":"ok", "message":"login"}})
    }
});

apiRoutes.get('/public/style.css', function(req, res) {
    res.sendFile(__dirname + "/public/css/" + "styles.css");
});

apiRoutes.get('/public/styles_pdf.css', function(req, res) {
    res.sendFile(__dirname + "/public/css/" + "styles_pdf.css");
});

apiRoutes.get('/public/TheSans-Plain-kthb.ttf', function(req, res) {
    fs.readFile(__dirname + "/public/fonts/" + "TheSans-Plain-kthb.ttf", function(error, content) {
        if (error) {
            if(error.code == 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/html' });
                res.end("error", 'utf-8');
            }
            else {
                res.writeHead(500);
                res.end('Font saknas: '+error.code+' ..\n');
            }
        }
        else {
            res.writeHead(200, { 'Content-Type': 'application/font-ttf' });
            res.end(content, 'utf-8');
        }
    });  
});

apiRoutes.get('/public/FarnhamDisplay-RegularOSF.ttf', function(req, res) {
    fs.readFile(__dirname + "/public/fonts/" + "FarnhamDisplay-RegularOSF.ttf", function(error, content) {
        if (error) {
            if(error.code == 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/html' });
                res.end("error", 'utf-8');
            }
            else {
                res.writeHead(500);
                res.end('Font saknas: '+error.code+' ..\n');
            }
        }
        else {
            res.writeHead(200, { 'Content-Type': 'application/font-ttf' });
            res.end(content, 'utf-8');
        }
    });
});

apiRoutes.post("/login", eventController.login)

apiRoutes.post("/logout", VerifyToken, eventController.logout)

apiRoutes.get("/admin", VerifyToken, eventController.readEventsPaginated)

apiRoutes.get("/calendar/published/slideshow", eventController.slideshow) 

apiRoutes.get("/calendar/published/slideshowimages", eventController.slideshowimages)

//Skapa event
apiRoutes.post("/calendar/event", VerifyToken, async function (req, res, next) {
    try {
        let guid = req.query.guid || req.body.guid
        let eventtime = req.query.eventtime || req.body.eventtime
        let create = await eventController.createEvent(guid, eventtime)
        res.send(create)
    } catch(err) {
        res.send(err.message)
    }
});

//Uppdatera event
apiRoutes.put("/calendar/event", VerifyToken, async function (req, res, next) {
    try {
        let guid = req.query.guid || req.body.guid
        let eventtime = req.query.eventtime || req.body.eventtime
        res.send(eventController.updateEvent(guid, eventtime))
    } catch(err) {
        res.send(err.message)
    }
});

//Ta bort event
apiRoutes.delete("/calendar/event", VerifyToken, async function (req, res, next) {
    try {
        let guid = req.query.guid || req.body.guid
        res.send(eventController.deleteEvent(guid))   
    } catch(err) {
        res.send(err.message)
    } 
});

//Uppdatera språk för event
apiRoutes.put("/calendar/eventlang/:id", VerifyToken, eventController.updateEventLang)

//Publicera event(används inte)
apiRoutes.post("/calendar/event/publish", VerifyToken, async function (req, res, next) {
    try {
        let events_id = req.query.events_id || req.body.events_id
        let publish = req.query.publish || req.body.publish
        res.send(await eventController.updateEventPublish(events_id, publish))
    } catch(err) {
        res.send(err.message)
    }
});

//Lägger till fält som ska visas för eventet
apiRoutes.post("/calendar/event/field", VerifyToken, async function (req, res, next) {
    try {
        let fields_id = req.body.fields_id
        let events_id = req.body.events_id
        res.send(await eventController.createEventField(events_id, fields_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Tar bort fält som ska visas för eventet
apiRoutes.delete("/calendar/event/field", VerifyToken, async function (req, res, next) {
    try {
        let fields_id = req.body.fields_id
        let events_id = req.body.events_id
        res.send(await eventController.deleteEventField(events_id, fields_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Sätter vilken bakgrundsfärg eventet ska ha
apiRoutes.post("/calendar/event/bgcolor", VerifyToken, async function (req, res, next) {
    try {
        let color_id = req.body.color_id
        let events_id = req.body.events_id
        res.send(await eventController.createEventBgColor(events_id, color_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Tar bort bakgrundsfärg för eventet
apiRoutes.delete("/calendar/event/bgcolor", VerifyToken, async function (req, res, next) {
    try {
        let color_id = req.body.color_id
        let events_id = req.body.events_id
        res.send(await eventController.deleteEventBgColor(events_id, color_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Sätter textfärg för eventet
apiRoutes.post("/calendar/event/textcolor", VerifyToken, async function (req, res, next) {
    try {
        let color_id = req.body.color_id
        let events_id = req.body.events_id
        res.send(await eventController.createEventTextColor(events_id, color_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Tar bort testfärg för event
apiRoutes.delete("/calendar/event/textcolor", VerifyToken, async function (req, res, next) {
    try {
        let color_id = req.body.color_id
        let events_id = req.body.events_id
        res.send(await eventController.deleteEventTextColor(events_id, color_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Sätter färg för kth-logo för eventet
apiRoutes.post("/calendar/event/logocolor", VerifyToken, async function (req, res, next) {
    try {
        let color_id = req.body.color_id
        let events_id = req.body.events_id
        res.send(await eventController.createEventLogoColor(events_id, color_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Tar bort färg för kth-logo för eventet
apiRoutes.delete("/calendar/event/logocolor", VerifyToken, async function (req, res, next) {
    try {
        let color_id = req.body.color_id
        let events_id = req.body.events_id
        res.send(await eventController.deleteEventLogoColor(events_id, color_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Sätter bild för eventet
apiRoutes.post("/calendar/event/image", VerifyToken, async function (req, res, next) {
    try {
        let images_id = req.body.images_id
        let events_id = req.body.events_id
        res.send(await eventController.createEventImage(events_id, images_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Tar bort färg för eventet
apiRoutes.delete("/calendar/event/image", VerifyToken, async function (req, res, next) {
    try {
        let images_id = req.body.images_id
        let events_id = req.body.events_id
        res.send(await eventController.deleteEventImage(events_id, images_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Sätter en imageoverlay för eventet
apiRoutes.post("/calendar/event/imageoverlay", VerifyToken, async function (req, res, next) {
    try {
        let enabled = req.body.enabled
        let events_id = req.body.events_id
        res.send(await eventController.createEventImageOverlay(events_id, enabled))
    } catch(err) {
        res.send(err.message)
    }
});

//Tar bort imageoverlay för eventet
apiRoutes.delete("/calendar/event/imageoverlay", VerifyToken, async function (req, res, next) {
    try {
        let enabled = req.body.enabled
        let events_id = req.body.events_id
        res.send(await eventController.deleteEventImageOverlay(events_id, enabled))
    } catch(err) {
        res.send(err.message)
    }
});

//Sätter opacity för overlay
apiRoutes.post("/calendar/event/imageoverlayopacity", VerifyToken, async function (req, res, next) {
    try {
        let opacity = req.body.opacity
        let events_id = req.body.events_id
        res.send(await eventController.createEventImageOverlayOpacity(events_id, opacity))
    } catch(err) {
        res.send(err.message)
    }
});

//Sätter om rubrik ska visas på bilden för eventet
apiRoutes.post("/calendar/event/imageheader", VerifyToken, async function (req, res, next) {
    try {
        let events_id = req.body.events_id
        res.send(await eventController.createEventImageHeader(events_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Tar bort om rubrik ska visas på bilden för eventet
apiRoutes.delete("/calendar/event/imageheader", VerifyToken, async function (req, res, next) {
    try {
        let events_id = req.body.events_id
        res.send(await eventController.deleteEventImageHeader(events_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Ordna/sortera fälten för eventen
apiRoutes.post("/calendar/event/sortfields", VerifyToken, async function (req, res, next) {
    try {
        res.send(await eventController.createEventFieldsOrder(req.body.fieldsOrder))
    } catch(err) {
        res.send(err.message)
    }
});

//Sätt linjemönster(mall från KTH grafisk profil) för bilden
apiRoutes.post("/calendar/event/linepattern", VerifyToken, async function (req, res, next) {
    try {
        let events_id = req.body.events_id
        let linepattern_id = req.body.linepattern_id
        res.send(await eventController.createEventLinePattern(events_id, linepattern_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Ta bort linjemönster(mall från KTH grafisk profil) för bilden
apiRoutes.delete("/calendar/event/linepattern", VerifyToken, async function (req, res, next) {
    try {
        let events_id = req.body.events_id
        res.send(await eventController.deleteEventLinePattern(events_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Sätt placering för linjemönster(mall från KTH grafisk profil) för bilden
apiRoutes.post("/calendar/event/linepatternplacement", VerifyToken, async function (req, res, next) {
    try {
        let events_id = req.body.events_id
        let linepatternplacement_id = req.body.linepatternplacement_id
        res.send(await eventController.createEventLinePatternPlacement(events_id, linepatternplacement_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Ta bort placering för linjemönster(mall från KTH grafisk profil) för bilden
apiRoutes.delete("/calendar/event/linepatternplacement", VerifyToken, async function (req, res, next) {
    try {
        let events_id = req.body.events_id
        res.send(await eventController.deleteEventLinePatternPlacement(events_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Sätt färg för linjemönster(mall från KTH grafisk profil) för bilden
apiRoutes.post("/calendar/event/linepatterncolor", VerifyToken, async function (req, res, next) {
    try {
        let color_id = req.body.color_id
        let events_id = req.body.events_id
        res.send(await eventController.createEventLinePatternColor(events_id, color_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Ta bort färg för linjemönster(mall från KTH grafisk profil) för bilden
apiRoutes.delete("/calendar/event/linepatterncolor", VerifyToken, async function (req, res, next) {
    try {
        let color_id = req.body.color_id
        let events_id = req.body.events_id
        res.send(await eventController.deleteEventLinePatternColor(events_id, color_id))
    } catch(err) {
        res.send(err.message)
    }
});

//Hämta sida för eventet
apiRoutes.get("/calendar/event/:id", async function (req, res, next) {
    try {
        let html_template = req.query.template || 'templates/smartsign_template_screen.html'
        let format = req.query.format || ''
        let orientation = req.query.orientation || 'portrait'
        if (req.params.id) {
            let page = await eventController.generateCalendarPage(req, req.params.id, html_template, format, orientation );
            res.send(page)
        }
    } catch(err) {
        res.send(err.message)
    }
});

/**
 * Hämta publicerad sida (används inte)
 */
apiRoutes.get("/calendar/event/image/:id", eventController.getPublishedPageAsImage)

/**
 * Generera publicerad sida som bild (används inte)
 */
apiRoutes.post("/calendar/event/:id", VerifyToken, eventController.generatePublishedPageAsImage)

/**
 * Skapa/hämta qr-kod för event
 */
apiRoutes.get("/calendar/event/qrcode/:id", async function (req, res, next) {
    try {
        let format = req.query.format || "string"
        if (req.params.id) {
            let qrcode = await eventController.generateQrCode(req.params.id,'',format);
            if(format == "image") {
                res.setHeader('Content-Type', 'image/jpeg');
            }
            if(format == "svg") {
                res.setHeader('Content-Type', 'image/svg+xml');
            }
            res.send(qrcode)
            
        }
    } catch(err) {
        res.send(err.message)
    }
});

//Ladda ner event i angivet format (pdf, png, jpeg)
apiRoutes.get("/calendar/download/:id", async function (req, res, next) {
    try {
        if (req.params.id) {
            let page = await eventController.generatePage(req.params.id, req.query.type, req.query.format, req.query.orientation);

            res.set({ 'Content-Type': 'application/' + req.query.type, 'Content-Length': page.length })
            res.send(page)
        }
    } catch(err) {
        res.send(err.message)
    }
});

//Hämta event som bild (används inte)
apiRoutes.get("/calendar/image/:id", async function (req, res, next) {
    try {
        if (req.params.id) {
            let template = req.query.template || 'templates/smartsign_template_screen.html'
            let format = req.query.format || 'screen'
            let orientation = req.query.orientation || 'portrait'
            let pageimage = await eventController.getPageAsImage(req.params.id, "", template, format, orientation);
            res.writeHead(200, {
                'Content-Type': 'image/png',
                'Content-Length': pageimage.length,
            });
            res.end(pageimage);
        }
    } catch(err) {
        res.send(err.message)
    }
});

//Hämtar publicerade events som slideshow(används inte)
apiRoutes.post("/calendar/published/slideshow", VerifyToken, async function (req, res, next) {
    try {
        let slideshow
        if (req.query.type == "html") {
            slideshow = await eventController.generatePublishedPages("html", req)
        }
        if (req.query.type == "images") {
            slideshow = await eventController.generatePublishedPages("images", req)
        }

        if (req.query.type == "all") {
            slideshow = await eventController.generatePublishedPages("all", req)
        }
        res.send(slideshow)
    } catch(err) {
        res.send(err.message)
    }
});

/**
 * Hämtar bilder från bildbanken
 */
// Servera bildfiler direkt (cachebara, laddas parallellt) istället för base64 i HTML
apiRoutes.use("/calendar/imagefile", express.static(path.join(__dirname, process.env.IMAGEBANKPATH), { maxAge: '7d', index: false }));

// Miniatyrer (webp, 480px) skapas vid första förfrågan och cachas i imagebank/thumbs
const THUMB_WIDTH = 480;
const thumbsDir = path.join(__dirname, process.env.IMAGEBANKPATH, 'thumbs');
apiRoutes.get("/calendar/imagethumb/:file", async function (req, res) {
    try {
        const file = path.basename(req.params.file);
        const source = path.join(__dirname, process.env.IMAGEBANKPATH, file);
        if (file !== req.params.file || !fs.existsSync(source)) {
            return res.sendStatus(404);
        }
        const thumb = path.join(thumbsDir, file.replace(/\.[^.]+$/, '') + '_' + THUMB_WIDTH + '.webp');
        if (!fs.existsSync(thumb)) {
            await fsp.mkdir(thumbsDir, { recursive: true });
            //Skriv till tempfil och döp om så att samtidiga anrop inte läser en halvskriven fil
            const tmp = thumb + '.' + randomUUID() + '.tmp';
            await sharp(source).rotate().resize({ width: THUMB_WIDTH, withoutEnlargement: true }).webp({ quality: 75 }).toFile(tmp);
            await fsp.rename(tmp, thumb);
        }
        res.set('Cache-Control', 'public, max-age=604800');
        res.sendFile(thumb);
    } catch(err) {
        console.log("imagethumb: " + err.message)
        res.sendStatus(500);
    }
});

const escapeHtml = (str) => String(str ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

apiRoutes.get("/calendar/images", async function (req, res) {
    try {
        const size = Math.min(Math.max(parseInt(req.query.size) || 12, 1), 100);

        //Hämta alla bilder (metadata) och visa bara en sida i taget
        let imagebank = await eventController.readImages()
        const totalpages = Math.max(Math.ceil(imagebank.length / size), 1);
        const page = Math.min(Math.max(parseInt(req.query.page) || 1, 1), totalpages);
        const pageimages = imagebank.slice((page - 1) * size, page * size);

        const pagination = totalpages > 1 ? `<div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-bottom:10px">
                        <button type="button" class="btn btn-outline-secondary" onclick="getImages(${page - 1})" ${page <= 1 ? 'disabled' : ''}>Föregående</button>
                        <span>Sida ${page} av ${totalpages} (${imagebank.length} bilder)</span>
                        <button type="button" class="btn btn-outline-secondary" onclick="getImages(${page + 1})" ${page >= totalpages ? 'disabled' : ''}>Nästa</button>
                    </div>` : ''

        let html = pagination + `<div style="display:flex;flex-direction:column;flex-wrap:wrap" id="images">`

        pageimages.forEach(image => {
            html += `<div style="margin-bottom:10px" class="card">
                            <div class="card-body">
                                <div style="display:flex;flex-direction:row;padding-bottom:10px">
                                    <div style="flex:1;display:flex;flex-direction:column">
                                        <label for="imageName_${image.id}">Namn</label>
                                        <input id="imageName_${image.id}" style="margin-bottom:10px" class="form-control" type="text" value="${escapeHtml(image.name)}">
                                        <div class="form-label">Bild</div>
                                        <a href="${process.env.APP_PATH}/api/v1/calendar/imagefile/${encodeURIComponent(image.fullpath)}" target="_blank" title="Öppna originalbilden">
                                            <img id="image_${image.id}" style="flex:2;width:100%" loading="lazy" src="${process.env.APP_PATH}/api/v1/calendar/imagethumb/${encodeURIComponent(image.fullpath)}"/>
                                        </a>
                                    </div>
                                    <div style="flex:1;display:flex;flex-direction:column;justify-content: flex-end;">
                                        <div style="display:flex;justify-content: flex-end;">
                                            <button id="updateImage_${image.id}" onclick="updateImage('${image.id}', 'imageName_${image.id}');" type="button" class="btn btn-success" style="margin-right:10px">
                                                Spara
                                            </button>
                                            <button id="deleteImage_${image.id}" onclick="deleteImage('${image.id}');" type="button" class="btn btn-danger">
                                                Ta bort
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>`
        });
        html += `</div>` + pagination

        res.send(html)
    } catch(err) {
        res.send(escapeHtml(err.message))
    }
});

/**
 * Uppdatera bild i bildbanken
 */
apiRoutes.put("/calendar/images/:id", VerifyToken, async function (req, res, next) {
    try {
        res.send(await eventController.updateImage(req.params.id, req.body.name ))
    } catch(err) {
        res.send(err.message)
    }
});

/**
 * Tar bort bild från bildbanken
 */
apiRoutes.delete("/calendar/images/:id", VerifyToken, async function (req, res, next) {
    try {
        res.send(await eventController.deleteImage(req.params.id))
    } catch(err) {
        res.send(err.message)
    }
});

/**
 * Ladda upp bild till bildbanken
 */
apiRoutes.post("/calendar/uploadfile", async function (req, res) {
    try {
        let targetFile = req.files.imgFile;
        let imagename = req.body.imagename

        var allowedMimes = ['image/jpeg', 'image/png'];
        if (allowedMimes.includes(targetFile.mimetype)) {
        } else {
            return res.status(400).send('File type not allowed');
        }
        let randomfilename = randomUUID() + path.extname(targetFile.name)
        let imagePath = path.join(__dirname, process.env.IMAGEBANKPATH+ '/' + randomfilename)
        let fullpath = path.join(randomfilename)
        targetFile.mv(imagePath, async (err) => {
            if (err)
                return res.status(500).send(err);
            let create = await eventController.createImage(fullpath, imagename, targetFile.size, targetFile.mimetype)
            return res.send({ status: "success", path: imagePath });
        });
    } catch(err) {
        res.send(err.message)
    }
});

/**
 * Hantera scanning av qr-kod
 * Sparar info om scanningen och skickar användare vidare till URL
 */
apiRoutes.get("/qrcode/:eventid", async function (req, res) {
    try {
        if (req.params.eventid) {
            //Hämta event
            let event = await eventController.readEventId(req.params.eventid)

            //Spara info
            eventController.createQrcodetracking(req.params.eventid, event[0].guid, req.headers["user-agent"]);

            //Skicka vidare
            res.redirect(event[0].guid);
        }
    } catch(err) {
        res.send(err.message)
    }
});

//Hämta inlagda generella QR-Koder och presentera i en modal datatable
apiRoutes.get("/qrcodes/general", async function (req, res) {
    try {
        res.write(`<div style="display:flex;flex-direction:column;flex-wrap:wrap" id="qrcodes">`)
        //Hämta alla qrkoder
        let qrcodes_general = await eventController.readQrCodesGeneral()
        let html = `<div style="margin-bottom:10px" class="card">
                        <div class="card-body">
                            <table id="QRCodeGeneraltable" class="table table-striped" style="width:100%">
                                <thead>
                                    <tr>
                                        <th>Id</th>
                                        <th>Url</th>
                                        <th>Beskrivning</th>
                                        <th>QR Kod</th>
                                        <th>Hantera</th>
                                        <th>Url</th>
                                    </tr>
                                </thead>
                                <tbody>`
                                qrcodes_general.forEach(row => {
                                    html += 
                                    `<tr>
                                        <td>${row.id}</td>
                                        <td><input class="form-control" type="text" id="row-${row.id}-url" name="row-${row.id}-url" value="${row.url}"> </td>
                                        <td><input class="form-control" type="text" id="row-${row.id}-desc" name="row-${row.id}-desc" value="${row.description}"> </td>
                                        
                                        <td>
                                            <div class="btn-group" style="margin-right:10px">
                                                <button id="qrcodebtn_${row.id}" onclick="getQrCodeGeneral('${row.id}', '', this);" type="button" class="btn btn-primary" data-toggle="tooltip" title="Ladda ner QR-code i PNG-format" data-placement="top">
                                                    Hämta QR Kod
                                                </button>
                                                <button type="button" class="btn btn-primary dropdown-toggle dropdown-toggle-split" data-bs-toggle="dropdown" aria-expanded="false" title="Välj format">
                                                    <span class="visually-hidden">Välj format</span>
                                                </button>
                                                <ul class="dropdown-menu">
                                                    <li><button type="button" class="dropdown-item" onclick="getQrCodeGeneral('${row.id}', '', document.getElementById('qrcodebtn_${row.id}'), 'png');">PNG</button></li>
                                                    <li><button type="button" class="dropdown-item" onclick="getQrCodeGeneral('${row.id}', '', document.getElementById('qrcodebtn_${row.id}'), 'svg');">SVG (vektor)</button></li>
                                                </ul>
                                            </div>
                                        </td>
                                        <td>
                                            <button id="updateQrCodeGeneral_${row.id}" onclick="updateQrCodeGeneral('${row.id}', 'row-${row.id}-url', 'row-${row.id}-desc');" type="button" class="btn btn-success" style="margin-right:10px">
                                                Spara
                                            </button>
                                            <button id="deleteQrCodeGeneral_${row.id}" onclick="deleteQrCodeGeneral('${row.id}');" type="button" class="btn btn-danger">
                                                Ta bort
                                            </button>
                                        </td>
                                        <td>${row.url}</td>
                                    </tr>`
                                });
                                html +=  
                                `</tbody>
                                <tfoot>
                                    <tr>
                                        <th>Id</th>
                                        <th>Url</th>
                                        <th>Beskrivning</th>
                                        <th>QR Kod</th>
                                        <th>Hantera</th>
                                        <th>Url</th>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>`
        res.write(html);
        res.write(`</div>`);
        res.end();
    } catch(err) {
        res.send(err.message)
    }
});

//Skapa QR-code URL generell
apiRoutes.post("/qrcode/general", async function (req, res, next) {
    try {
        
        if (req.body.url) {
            let result = await eventController.createQrCodeGeneral(req.body.url, req.body.desc);
            res.send(result)
            
        } else {
            res.status(400).send("mandatory url missing")
        }
    } catch(err) {
        res.send(err.message)
    }
});

//Uppdatera QR-code URL generell
apiRoutes.put("/qrcode/general", async function (req, res, next) {
    try {

        if (req.body.id && req.body.url) {
            let result = await eventController.updateQrCodeGeneral(req.body.id, req.body.url, req.body.desc);
            res.send(result)
            
        } else {
            res.status(400).send("mandatory url missing")
        }
    } catch(err) {
        res.send(err.message)
    }
});

//Ta bort QR-code URL generell
apiRoutes.delete("/qrcode/general", async function (req, res, next) {
    try {
        
        if (req.body.id) {
            let result = await eventController.deleteQrCodeGeneral(req.body.id);
            res.send(result)
            
        } else {
            res.status(400).send("id missing")
        }
    } catch(err) {
        res.send(err.message)
    }
});

//Returnera QR-code generell som png-bild
apiRoutes.get("/qrcode/general/generate/:id", async function (req, res, next) {
    try {
        if (req.params.id) {
            if (req.query.format == "svg") {
                const svg = await eventController.generateQrCodeGeneral(req.params.id, "svg");
                res.setHeader('Content-Type', 'image/svg+xml');
                return res.send(svg);
            }
            let qrcode = await eventController.generateQrCodeGeneral(req.params.id);
            const im = qrcode.split(",")[1];
            const img = Buffer.from(im, 'base64');

            res.writeHead(200, {
                'Content-Type': 'image/png',
                'Content-Length': img.length
            });
            
            res.end(img); 
        }
    } catch(err) {
        res.send(err.message)
    }
});

//Skicka vidare till rätt url från en QRCode-scanning och spara statistik
apiRoutes.get("/qrcode/general/:id", async function (req, res) {
    try {
        if (req.params.id) {
            //Hämta url
            let qrcode = await eventController.readQrCodeGeneral(req.params.id);

            //Spara info
            eventController.createQrcodetracking(0, qrcode[0].url, req.headers["user-agent"]);

            //Skicka vidare
            res.redirect(qrcode[0].url);
        }
    } catch(err) {
        res.send(err.message)
    }
});

//Hämta qrcodetrackingstatistik och presentera i modal datatable
apiRoutes.get("/qrcodetracking", async function (req, res) {
    try {
        res.write(`<div style="display:flex;flex-direction:column;flex-wrap:wrap" id="qrtrackingstats">`)

        //Hämta qrtrackingstatistik och presentera i en Data Table
        let qrtracking = await eventController.readQrcodetracking()  
        let html = `<div style="margin-bottom:10px" class="card">
                        <div class="card-body">
                            <div id="date-filter" style="width:300px">
                                <label for="start-date">Start Date:</label>
                                <input type="date" id="start-date">
                                <label for="end-date">End Date:</label>
                                <input type="date" id="end-date">
                            </div>
                            <table id="qrtrackingtable" class="table table-striped" style="width:100%">
                                <thead>
                                    <tr>
                                        <th>Eventid</th>
                                        <th>Url</th>
                                        <th>Nr of Scans</th>
                                    </tr>
                                </thead>
                                <tbody>`
                                qrtracking.forEach(row => {
                                //for(let i=0 ; i < 25 ; i++) {
                                    html += 
                                    `<tr>
                                        <td>${row.events_id}</td>
                                        <td>${row.url}</td>
                                        <td>${row.nrofscans}</td>
                                    </tr>`
                                });
                                html +=  
                                `</tbody>
                                <tfoot>
                                    <tr>
                                        <th>Eventid</th>
                                        <th>Url</th>
                                        <th>Nr of Scans</th>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>`
        res.write(html);
        res.write(`</div>`);
        res.end();
    } catch(err) {
        res.send(err.message)
    }
});

//Hämta alla qrcodetrackings och presentera i modal datatable
apiRoutes.get("/qrcodetracking/all", async function (req, res) {
    try {

        //Hämta qrtrackingstatistik och presentera i en Data Table
        let qrtracking = await eventController.readAllQrcodetracking()  

        res.write(`<div style="display:flex;flex-direction:column;flex-wrap:wrap" id="qrtrackingstats">`)
        let html = `<div style="margin-bottom:10px" class="card">
                        <div class="card-body">
                            <table id="qrtrackingtable" class="table table-striped" style="width:100%">
                                <thead>
                                    <tr>
                                        <th>Eventid</th>
                                        <th>Url</th>
                                        <th>Browser</th>
                                        <th>Scantime</th>
                                    </tr>
                                </thead>
                                <tbody>`
                                qrtracking.forEach(row => {
                                //for(let i=0 ; i < 25 ; i++) {
                                    html += 
                                    `<tr>
                                        <td>${row.events_id}</td>
                                        <td>${row.url}</td>
                                        <td>${row.browser}</td>
                                        <td>${row.scantime}</td>
                                    </tr>`
                                });
                                html +=  
                                `</tbody>
                                <tfoot>
                                    <tr>
                                    <th>Eventid</th>
                                    <th>Url</th>
                                    <th>Browser</th>
                                    <th>Scantime</th>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>`
        res.write(html);
        res.write(`</div>`);
        res.end();
    } catch(err) {
        res.send(err.message)
    }
});

//Hämta qrcodetrackingstatistik för period och presentera i modal datatable
apiRoutes.get("/qrcodetracking/:fromdate/:todate", async function (req, res) {
    try {
        res.write(`<div style="display:flex;flex-direction:column;flex-wrap:wrap" id="qrtrackingstats">`)

        //Hämta qrtrackingstatistik och presentera i en Data Table
        let qrtracking = await eventController.readQrcodetrackingByTimePeriod(req.params.fromdate, req.params.todate)

        let html = `<div style="margin-bottom:10px" class="card">
                        <div class="card-body">
                            <table id="qrtrackingtable" class="table table-striped" style="width:100%">
                                <thead>
                                    <tr>
                                        <th>Url</th>
                                        <th>First scan</th>
                                        <th>Last scan</th>
                                        <th>Nr of Scans</th>
                                    </tr>
                                </thead>
                                <tbody>`
                                qrtracking.forEach(row => {
                                    html += 
                                    `<tr>
                                        <td>${row.url}</td>
                                        <td>${row.first_scan}</td>
                                        <td>${row.last_scan}</td>
                                        <td>${row.nrofscans}</td>
                                    </tr>`
                                });
                                html +=  
                                `</tbody>
                                <tfoot>
                                    <tr>
                                    <th>Url</th>
                                    <th>First scan</th>
                                    <th>Last scan</th>
                                    <th>Nr of Scans</th>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>`
        res.write(html);
        res.write(`</div>`);
        res.end();
    } catch(err) {
        res.send(err.message)
    }
});

//Hämta dagens wifi
apiRoutes.get("/dailywifi", async function (req, res, next) {
    try {
        let lang = req.query.lang || 'en'
        let format = req.query.format || ''
        let page = await eventController.generateDailyWiFiPage(format, lang);
        if (format == 'json' && !page) {
            return res.status(404).send('')
        }
        res.send(page)
    } catch(err) {
        console.log(err)
        res.status(500).send('Error')
    }
});

//Skapa pdf för dagens Wwfi
apiRoutes.get("/dailywifi/pdf", async function (req, res, next) {
    try {

        let pdf = await eventController.generatePdfPageDailyWifi(req.query.format);
        res.set({ 'Content-Type': 'application/pdf', 'Content-Length': pdf.length })
        res.send(pdf)

    } catch(err) {
        console.log(err)
        res.status(500).send('Error')
    }
});

/**
 * Hämta besöksdata från IMAS Api
 */
apiRoutes.get("/imas/realtime",  async function (req, res, next) {
    try {
        let realTimeData = await eventController.getImasRealtime();
        res.send(realTimeData)
    } catch(err) {
        res.send(err.message)
    }
});

//Skapa sida för att visa besöksdata på skärmar/kioskdatorer etc
apiRoutes.get("/imas/smartsignpage", async function (req, res) {
    try {
        let kiosk
        req.query.kiosk == 'true' ? kiosk = true : kiosk = false;
        let serverurl
        req.query.internal == 'true' ? serverurl = process.env.SERVERURL : serverurl = process.env.EXTERNALSERVERURL;
        res.render('imas', {smartsignconfig: {"kiosk" : kiosk, "serverurl" : serverurl, "lang": req.query.lang || 'sv'}});
    } catch(err) {
        res.send(err.message)
    }

});

//Skapa sida för att visa besöksdata på skärmar/kioskdatorer etc
apiRoutes.get("/visitorsmap/smartsignpage", async function (req, res) {
    try {
        let kiosk
        req.query.kiosk == 'true' ? kiosk = true : kiosk = false;
        let serverurl
        req.query.internal == 'true' ? serverurl = process.env.SERVERURL : serverurl = process.env.EXTERNALSERVERURL;

        const result = await eventController.getAppSettings(1);
        const mapconfig = result.appsettings.config;

        res.render('visitorsmap/index', {
            smartsignconfig: {
                "kiosk" : kiosk, 
                "serverurl" : serverurl, 
                "lang": req.query.lang || 'sv',
                "mapconfig": mapconfig
            }
        });
    } catch(err) {
        res.send(err.message)
    }

});

//Skapa sida för att visa besöksdata på skärmar/kioskdatorer etc
apiRoutes.get("/visitorsgauge/smartsignpage", async function (req, res) {
    try {
        let kiosk
        req.query.kiosk == 'true' ? kiosk = true : kiosk = false;
        let serverurl
        req.query.internal == 'true' ? serverurl = process.env.SERVERURL : serverurl = process.env.EXTERNALSERVERURL;

        const result = await eventController.getAppSettings(1);
        const appconfig = result.appsettings.config;

        res.render('visitorsgauge/index', {
            smartsignconfig: {
                "kiosk" : kiosk, 
                "serverurl" : serverurl, 
                "lang": req.query.lang || 'sv',
                "appconfig": appconfig,
                "sites" : [
                            ['gaugeHB', 'Hela Biblioteket', 'Hela biblioteket', 'KTH Library', 'gauge-header-large', true],
                            ['gaugeSOG', 'Sydöstra Galleriet', 'Sydöstra galleriet', 'South-East Gallery', 'gauge-header-medium', true],
                            ['gaugeNG', 'Norra Galleriet', 'Norra galleriet', 'North Gallery', 'gauge-header-medium', true],
                            ['gaugeSG', 'Södra Galleriet', 'Södra galleriet', 'South Gallery', 'gauge-header-medium', true],
                            ['gaugeANGDOMEN', 'Ångdomen', 'Ångdomen', 'Ångdomen', 'gauge-header-medium', true],
                            ['gaugeOM', 'Newton', 'Newton', 'Newton', 'gauge-header-medium', true]
                        ]
            }
        });
    } catch(err) {
        res.send(err.message)
    }

});

/**
 * Skapa sida för att visa besöksdata i CMS polopoly
 */
apiRoutes.get("/imas/polopoly", async function (req, res) {
    try {
        let serverurl
        req.query.internal == 'true' ? serverurl = process.env.SERVERURL : serverurl = process.env.EXTERNALSERVERURL;
        res.render('imaspolopoly', {smartsignconfig: {"serverurl" : serverurl, "lang": req.query.lang || 'sv', "nojquery" : req.query.nojquery, "start": req.query.start}});
    } catch(err) {
        res.send(err.message)
    }

});

/**
 * Skapa bild för besöksdata(används inte)
 */
apiRoutes.get("/imas/image", async function (req, res, next) {
    try {
        let pageimage = await eventController.getImasAsImage();
        res.writeHead(200, {
            'Content-Type': 'image/png',
            'Content-Length': pageimage.length,
        });
        res.end(pageimage);
    } catch(err) {
        res.send(err.message)
    }
});

apiRoutes.get('/floorsvg/:id', async (req, res) => {
    const floorId = req.params.id;

    const response = await eventController.getFloorSvg(floorId);
    if (response.status === 'error') {
        return res.status(404).json({ error: response.message });
    }
    res.set('Content-Type', 'image/svg+xml');
    res.send(response.svgContent);
});

//Testsida
apiRoutes.get('/ritning', (req, res) => {
    // Hämta floors från din .env (t.ex. "64,65,66")
    const floorConfig = process.env.FLOOR_IDS || "";
    const floorList = floorConfig.split(',').map(id => id.trim()).filter(id => id !== "");

    // Här väljer vi vilken fil i /views som ska visas (utan .ejs filändelse)
    res.render('floorplan', { 
        availableFloors: floorList,
        title: "Bokningsöversikt Biblioteket"
    });
});

/**
 * Skapa bild för att visa aktuell timmes bokningsläge för grupprum (används inte)
 */
apiRoutes.get("/grb/image", async function (req, res, next) {
    try {
        let pageimage = await eventController.getGrbAsImage();

        const lastModified = new Date().toUTCString();
        res.writeHead(200, {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0',
            'Content-Type': 'image/jpeg',
            'Last-Modified': lastModified,
            'Content-Length': pageimage.length,
        });
        res.end(pageimage);
    } catch(err) {
        res.send(err.message)
    }
});

/**
 * Skapa bild för att visa bokningsläge för timeedit (används inte)
 */
apiRoutes.get("/timeedit/image", async function (req, res, next) {
    try {
        let pageimage = await eventController.getTimeeditAsImage();
        res.writeHead(200, {
            'Content-Type': 'image/jpeg',
            'Content-Length': pageimage.length,
        });
        res.end(pageimage);
    } catch(err) {
        res.send(err.message)
    }
});

/**
 * Skapa sida för att visa aktuell timmes bokningsläge för grupprum
 */
apiRoutes.get("/grb/smartsignpage", async function (req, res) {
    try {
        let kiosk
        req.query.kiosk == 'true' ? kiosk = true : kiosk = false;
        let bookingystemapiserverurl
        req.query.internal == 'true' ? bookingystemapiserverurl = process.env.BOOKINGSYSTEM_API_SERVERURL : bookingystemapiserverurl = process.env.BOOKINGSYSTEM_EXTERNAL_API_SERVERURL;
        res.render('grb', {smartsignconfig: {"kiosk" : kiosk, "bookingystemapiserverurl" : bookingystemapiserverurl,}});
    } catch(err) {
        res.send(err.message)
    }

});

/**
 * Skapa sida för att visa aktuell timmes bokningsläge för grupprum
 */
apiRoutes.get("/grbmap/smartsignpage", async function (req, res) {
    try {
        let bookingystemapiserverurl

        const ALLOWED_TITLE_CLASSES = ['titleimage', 'titleimage-dark', 'titleimage-light'];
        const titleimageclass = ALLOWED_TITLE_CLASSES.includes(req.query.titleimageclass) 
            ? req.query.titleimageclass 
            : 'titleimage';

        const kiosk = req.query.kiosk === 'true';  // Enklare
        const hidelogo = req.query.hidelogo === 'true';
        const hidekthname = req.query.hidekthname === 'true';

        req.query.internal == 'true' ? bookingystemapiserverurl = process.env.BOOKINGSYSTEM_API_SERVERURL : bookingystemapiserverurl = process.env.BOOKINGSYSTEM_EXTERNAL_API_SERVERURL;

        const result = await eventController.getAppSettings(1);
        const mapconfig = result.appsettings.config;

        res.render('grbmap/index', {
            smartsignconfig: {
                "kiosk" : kiosk, 
                "bookingystemapiserverurl" : bookingystemapiserverurl,
                "titleimageclass": titleimageclass,
                "titleimagesrc": "" + process.env.GRB_SMARTSIGN_MAP_TITLEIMG_SRC + "",
                "hidelogo": hidelogo,
                "hidekthname": hidekthname,
                "mapconfig": mapconfig
            }
        });
    } catch(err) {
        console.error('[ERROR] /grbmap/smartsignpage:', err);
        res.status(500).json({ 
            error: 'Failed to load group rooms map',
            status: 'error'
        });
    }

});

/**
 * Skapa sida för att visa bokningsläge för timeedit
 */
apiRoutes.get("/timeedit/smartsignpage", async function (req, res) {
    try {
        let kiosk
        req.query.kiosk == 'true' ? kiosk = true : kiosk = false;
        res.render('timeedit', {smartsignconfig: {"kiosk" : kiosk}});
    } catch(err) {
        res.send(err.message)
    }

});

/**
 * Skapa sida för att visa vad som händer i biblioteket idag(från timeedit och outlookkalender)
 */
apiRoutes.get("/librarytoday/smartsignpage", async function (req, res) {
    try {
        let kiosk
        req.query.kiosk == 'true' ? kiosk = true : kiosk = false;
        res.render('librarytoday', {smartsignconfig: {"kiosk" : kiosk}});
    } catch(err) {
        res.send(err.message)
    }

});

/**
 * Händelser från bibliotekets kalender (RSS) för ett visst datum, till librarytoday.
 * Hämtas på servern (inga CORS-problem) och cachas en kort stund.
 * Svarar med [{ title, location, start, end }] där start/end har formatet "YYYY-MM-DD HH:MM:00"
 */
const librarycalendarcache = {};
apiRoutes.get("/librarytoday/calendar", async function (req, res) {
    try {
        const date = req.query.date;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
            return res.status(400).json({ error: "date (YYYY-MM-DD) krävs" });
        }
        const lang = req.query.language == 'sv' ? 'sv' : 'en';
        const feedurl = lang == 'sv' ? process.env.RSSFEED_SV : process.env.RSSFEED;

        let cached = librarycalendarcache[lang];
        if (!cached || Date.now() - cached.time > 5 * 60 * 1000) {
            const feed = await new RssParser().parseURL(feedurl);
            cached = librarycalendarcache[lang] = { time: Date.now(), items: feed.items };
        }

        const events = [];
        for (const item of cached.items) {
            const text = item.contentSnippet || '';
            // "Time: Thu 2026-11-19  11.00 - 12.00" / "Tid: To 2026-11-19 kl 11.00 - 12.00"
            const t = text.match(/(\d{4}-\d{2}-\d{2})\s+(?:kl\s+)?(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})[.:](\d{2})/);
            if (!t || t[1] != date) continue;
            const l = text.match(/(?:Location|Plats):[ \t]*(.*)/);
            const location = l ? l[1].trim() : '';
            const hhmm = (h, m) => String(h).padStart(2, '0') + ':' + m + ':00';
            events.push({
                title: item.title,
                location: location,
                start: t[1] + ' ' + hhmm(t[2], t[3]),
                end: t[1] + ' ' + hhmm(t[4], t[5])
            });
        }
        res.json(events);
    } catch(err) {
        console.log("librarytoday/calendar: " + err.message)
        res.status(500).json({ error: err.message });
    }
});

/**
 * Skapa sida för att visa dagens bokningar i ångdomen
 */
apiRoutes.get("/angdomen/smartsignpage", async function (req, res) {
    try {
        let kiosk
        let image
        req.query.kiosk == 'true' ? kiosk = true : kiosk = false;
        req.query.image == 'true' ? image = true : image = false;
        res.render('angdomen', {smartsignconfig: {"kiosk" : kiosk, "image": image}});
    } catch(err) {
        res.send(err.message)
    }

});

/**
 * Skapa sida för att visa öppettider
 */
apiRoutes.get("/openinghours/smartsignpage", async function (req, res) {
    try {
        let kiosk
        req.query.kiosk == 'true' ? kiosk = true : kiosk = false;
        res.render('openinghours', {smartsignconfig: {"kiosk" : kiosk}});
    } catch(err) {
        res.send(err.message)
    }

});

/**
 * Skapa sida för att hanetera appinställningar
 */
apiRoutes.get("/appsettings", VerifyToken, async function (req, res) {
    try {
        // Vi utgår från att du vill hämta inställningarna för id 1
        // (Du kan även hämta detta från req.query.id om det varierar)
        const id = 1; 
        const result = await eventController.getAppSettings(id);

        const apiPath = process.env.APIROUTESPATH || '';
        if (result.status === "ok") {
            // Här renderar vi din ejs-fil (t.ex. 'admin_settings.ejs')
            // Vi skickar med 'smartsignconfig' så att din loop i EJS fungerar
            res.render("appsettings", { 
                appsettings: result.appsettings,
                smartsignconfig: result.appsettings.config, // För enkel åtkomst i EJS
                apiPath: apiPath
            });
        } else {
            // Om något gick fel i controllern (t.ex. hittade inte ID)
            res.status(404).send(result.message);
        }
    } catch (error) {
        console.error("Route error:", error);
        res.status(500).send("Ett oväntat fel uppstod vid laddning av inställningar.");
    }
});

apiRoutes.post('/appsettings/update/:id', VerifyToken, async (req, res) => {
    // Vi skickar bara vidare kontrollen till din controller-funktion
    await eventController.updateAppSettings(req, res);
});



/**
 * Hämtar bokningar från kalender i outlook/exchange
 */
apiRoutes.get("/outlook/calendaritems/emailaddress/:emailaddress", eventController.getExchangeCalendarItems);

/**
 * Hämtar miljövariabler
 */
apiRoutes.get('/env', (req, res) => {
    res.json({
        bookingsystem_external_api_serverurl : process.env.BOOKINGSYSTEM_EXTERNAL_API_SERVERURL,
        outlookcategories : process.env.OUTLOOKCATEGORIES
    });
});

apiRoutes.get('/wagner-map-json', async (req, res) => {
    const filePath = '/app/kth_map_3d.json';

    try {
        
        // Läs filen direkt från disk
        const rawData = fs.readFileSync(filePath, 'utf8');
        
        // Parsa och skicka JSON
        const data = JSON.parse(rawData);
        res.json(data);

    } catch (error) {
        // Om filen inte finns (t.ex. workern har inte kört än)
        if (error.code === 'ENOENT') {
            console.warn("Wagner-cache saknas på disk. Försöker hämta live som fallback...");
        }

        console.error(`[Wagner Local Read Error] ${new Date().toISOString()}:`, error.message);
        res.status(500).json({ 
            error: "Internt fel vid läsning av kartdata",
            message: error.message 
        });
    }
});

// Pythagoras 
apiRoutes.get('/workspace/:floorId', async (req, res) => {
    try {
        const response = await fetch(
            `https://kth.pythagoras.se/datamanager/rest/v1/floor/${req.params.floorId}/workspace/info`,
            {
                headers: {
                    'api_key': process.env.PYTHAGORAS_API_KEY_READ,
                    'Accept': 'application/json'
                }
            }
        );
        const data = await response.json();
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Proxy endpoint för GeoJSON
apiRoutes.get('/geojson/:floorId', async (req, res) => {
    try {
        const response = await fetch(
            `https://kth.pythagoras.se/datamanager/rest/v1/floor/${req.params.floorId}/geojson`,
            {
                headers: {
                    'api_key': process.env.PYTHAGORAS_API_KEY_READ,
                    'Accept': 'application/json'
                }
            }
        );
        const data = await response.json();
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


/**
 * Sätt sökväg för Api
 */
app.use(process.env.APIROUTESPATH, apiRoutes);

/**
 * Skapa webserver
 */
const server = app.listen(process.env.PORT || 3002, function () {
    const port = server.address().port;
    console.log(new Date().toLocaleString());
    console.log("App now running on port", port);
});

/**
 * Skapa socketserver
 */
const io = socketIo(server, {path: process.env.SOCKETIOPATH})

const sockets = {}

/**
 * Initera session för socker
 */
io.on("connection", (socket) => {
    socket.on("connectInit", (sessionId) => {
        sockets[sessionId] = socket.id
        app.set("sockets", sockets)
    })
})

app.set("io", io)

