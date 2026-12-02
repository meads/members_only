# Members Only

database: members_only
tables:
    users
        id
        first_name
        last_name
        username # email
        passwords
        is_member (default "false" or 0) # membership_status
        is_admin (default "false" or 0)

    messages
        id
        title
        added # timestamp invisible in UI to non-members
        text
        user_id # in the UI this will be the username of message creator, invisible to non-members

setup authentication using passport
add a confirmPassword field to the sign-up form and validate using express-validator custom validator

When users sign up, they should not be automatically given membership status.
    Add a page where members can “join the club” by entering a secret passcode
        if they enter the correct secret passcode then update their membership_status from non-member to member
        by setting is_member on the user record.

When a user is logged in give them a link to “Create a new message” (but only show it if they’re logged in!)

Display all member messages on the home page, but only show the author and date of the messages to other club-members.

Add an optional field to the user model called Admin and then add the ability to delete messages, but only allow users who have admin == true to see the delete-button and delete messages. You’ll need to add a way to actually mark a user as an ‘admin’ so either add another secret pass-code page, or just put an “is admin” checkbox on the sign-up form.

Anyone who comes to the site should be able to see a list of all messages, with the author’s name hidden

Users should be able to sign-up and create messages, but ONLY users that are members should be able to see the author and date of each message.

Should have an Admin user that is able to see everything and also has the ability to delete messages


pages:
    admin # join as admin with passcode
    index # messages (view model is join on messages and users)
    join # join as member with passcode (redirect to messages on POST)
    login  # (redirect to messages on POST)
    message # create a new message
    signup # (redirect to login on POST)


## .env example

```bash
DB_USER=node_app_user
DB_PASSWORD=node_app_user
DB_HOST=localhost
DB_PORT=5432
DB_NAME=members_only
APP_PORT=8080
SESSION_SECRET="secret"
MEMBERSHIP_PASSCODE="chats"
ADMIN_PASSCODE="bats"
```