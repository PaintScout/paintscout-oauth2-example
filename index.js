/* **********

PaintScout Oauth2 Demo
-------

This is a simple express app for connecting an integration to PaintScout using
the OAuth2 grant method.

When run, this will run a simple express server that provides a "Connect to PaintScout"
link. Clicking on this link will trigger the OAuth2 grant method, and then
retrieve /userinfo using the retrieved access_token.

************ */

/*  Your app's client_id, client_secret, & PaintScout's auth domain
    should be included in the .env file for this app.
    
    These will all be provided by PaintScout
    
    See .env-sample for an example, and then paste given credentials there
*/
require('dotenv').config()
const { 
        PS_AUTH_DOMAIN: authDomain, 
        PS_AUTH_CLIENT_ID: clientId, 
        PS_AUTH_CLIENT_SECRET: clientSecret,
        PS_API_URL: apiUrl
} = process.env

const express = require('express')
const app = express()

/*  This redirectUri must be set on the API side by PaintScout. 
    Eventually, it should be your app's OAuth2 callback URL - but
    for this sample app, it would be the express app listening on
    the port below.

    When you're building and/or deploying - make sure to provide
    the callback URL to PaintScout.
*/ 
const listenPort = 3000
const redirectUri = `http://localhost:${listenPort}/callback`

/*  The below scope & audience are required */
const scope = 'openid profile email offline_access'
const audience = 'https://openapi.paintscout.com'

/*  This is not a production-safe method of dealing with the
    login process state. For demo-purposes only.
*/
const state = Date.now().toString()

const authorizeUrl = `${authDomain}/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${encodeURIComponent(scope)}&audience=${audience}&state=${state}`

app.get('/', async (req, res) => {
    res.send(`<html><body><a href="${authorizeUrl}">Connect to PaintScout</a></body></html>`)
})

app.get('/callback', async (req, res) => {    
    /*  This endpoint should be a return from the auth server.
        If code/state validate, make a request for a token 
        using the provided code.
        
        If successful, an access_token should be returned.

        This access_token can be stored & re-used until it expires.
        
        A refresh_token is also provided which can be used to request
        a new access_token.
    */
    if (req.query.code && req.query.state === state) {
        const body = {
            code: req.query.code,
            client_id: clientId,
            client_secret: clientSecret,
            grant_type: 'authorization_code',
            redirect_uri: redirectUri,
            scope,
            audience
        }

        const f = await fetch(`${authDomain}/oauth/token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams(body)
        })
        const accessTokenResult = await f.json() // access_token, refresh_token, id_token, scope, expires_in, token_type

        console.log(accessTokenResult)

        /*  Make an actual request using the provided access_token 
        */
        if (accessTokenResult.access_token) {
            const f = await fetch(`${apiUrl}/quotes/`, {  
                headers: {
                    Authorization: `Bearer ${accessTokenResult.access_token}`
                }
            })
            const userInfoResult = await f.json()
            return res.send(`<html><body><pre>${JSON.stringify(userInfoResult, null, 2)}</pre></body></html>`)
            
        }

        res.send('error!')
    } else {
        return res.send('error! unable to validate code & state')
    }
    
})

app.listen(listenPort, () => console.log(`Listening on port ${listenPort}`))