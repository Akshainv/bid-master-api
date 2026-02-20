const { OAuth2Client } = require('google-auth-library');
const axios = require('axios');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Verify Google ID Token
 * @param {string} token - Google ID Token
 * @returns {Promise<object>} - User data
 */
const verifyGoogleToken = async (token) => {
    try {
        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();

        return {
            email: payload['email'],
            name: payload['name'],
            picture: payload['picture'],
            google_id: payload['sub']
        };
    } catch (error) {
        console.error('Google Verification Error:', error.message);
        throw new Error('Invalid Google token');
    }
};

/**
 * Verify Facebook Access Token
 * @param {string} token - Facebook Access Token
 * @returns {Promise<object>} - User data
 */
const verifyFacebookToken = async (token) => {
    try {
        const url = `https://graph.facebook.com/me?fields=id,name,email,picture&access_token=${token}`;
        const response = await axios.get(url);
        const data = response.data;

        if (data.error) {
            throw new Error(data.error.message);
        }

        return {
            email: data.email,
            name: data.name,
            picture: data.picture?.data?.url,
            facebook_id: data.id
        };
    } catch (error) {
        console.error('Facebook Verification Error:', error.message);
        throw new Error('Invalid Facebook token');
    }
};

module.exports = {
    verifyGoogleToken,
    verifyFacebookToken
};
