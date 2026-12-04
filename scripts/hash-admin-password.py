"""Create a PBKDF2 hash for ADMIN_PASSWORD_HASH without echoing the password."""
import base64
import getpass
import hashlib
import secrets

password = getpass.getpass('Admin password: ')
confirmation = getpass.getpass('Repeat password: ')
if password != confirmation:
    raise SystemExit('Passwords do not match.')
if len(password) < 10:
    raise SystemExit('Use at least 10 characters.')
salt = secrets.token_bytes(16)
digest = hashlib.pbkdf2_hmac('sha256', password.encode(), salt, 100000)
print('pbkdf2_sha256$100000$' + base64.b64encode(salt).decode() + '$' + base64.b64encode(digest).decode())
