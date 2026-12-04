# Hook: Gate Keeper
Trigger: File saved in src/lib/rites/**

Review the change: every delete path must create the archive tag first and must call the safety gate; protected/default and open-PR branches must never be deletable. Report any violation and fix it.
