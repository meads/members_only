# Members Only

database: members_only
tables:
    users
        id
        first_name
        last_name
        username <- email
        passwords
        membership_status
        is_admin

    messages
        id
        title
        timestamp
        text
        user_id

setup authentication using passport
add a confirmPassword field to the sign-up form and validate using express-validator custom validator

When users sign up, they should not be automatically given membership status.
    membership_status = member or non-member
    Add a page where members can “join the club” by entering a secret passcode
        if they enter the correct secret passcode then update their membership_status from non-member to member

When a user is logged in give them a link to “Create a new message” (but only show it if they’re logged in!)

Display all member messages on the home page, but only show the author and date of the messages to other club-members.

Add an optional field to the user model called Admin and then add the ability to delete messages, but only allow users who have admin == true to see the delete-button and delete messages. You’ll need to add a way to actually mark a user as an ‘admin’ so either add another secret pass-code page, or just put an “is admin” checkbox on the sign-up form.

Anyone who comes to the site should be able to see a list of all messages, with the author’s name hidden

Users should be able to sign-up and create messages, but ONLY users that are members should be able to see the author and date of each message.

Should have an Admin user that is able to see everything and also has the ability to delete messages
