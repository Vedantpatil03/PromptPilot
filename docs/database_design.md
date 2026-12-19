# Database design

MongoDB Atlas is the intended persistence layer. Users, tasks, agent logs, and
results are kept in separate collections. Repository modules isolate database
access from API and agent code.
