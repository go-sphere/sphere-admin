const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** English. The other languages have the same messages. */
export const en = {
  tag: "en",
  messages: {
    // Everywhere
    loading: "Loading",
    close: "Close",
    cancel: "Cancel",
    confirm: "Confirm",
    remove: "Remove",
    tryAgain: "Try again",
    reload: "Reload",
    select: "Select…",
    search: "Search",
    nothingFound: "Nothing found",
    removeNamed: (name: string) => `Remove ${name}`,

    // Errors
    unreachable: "Cannot reach the server",
    timedOut: "The server took too long to answer",
    notJson: "The server did not answer with JSON",
    requestFailed: (status: number) => `Request failed (${status})`,
    logoutFailed: (reason: string) => `Could not log out: ${reason}`,
    someFailed: (failed: number, total: number, reason: string) =>
      `${failed} of ${total} failed: ${reason}`,
    copyFailed: "The browser did not allow copying",
    invalidJson: (reason: string) => reason,

    // Login
    loginHint: "Log in with your admin account.",
    username: "Username",
    password: "Password",
    login: "Log in",
    loggingIn: "Logging in…",
    sessionEnded: "Log in again",
    sessionEndedHint:
      "Your session has ended. This page stays as it is: go on afterwards, and repeat your last action if it was not saved.",

    // The frame around the pages
    navigation: "Navigation",
    skipToPage: "Skip to the page",
    breadcrumb: "Breadcrumb",
    collapseMenu: "Collapse menu",
    expandMenu: "Expand menu",
    openMenu: "Open menu",
    goTo: "Go to…",
    goToPage: "Go to a page",
    searchPages: "Type to search the pages.",
    noPageFound: "No page found",
    noRoles: "No roles",
    theme: "Theme",
    themeSystem: "Like the system",
    themeLight: "Light",
    themeDark: "Dark",
    logout: "Log out",
    updateTitle: "A new version is available",
    updateHint: "Save your work first.",
    later: "Later",

    // Instead of a page
    noAccess: "No access",
    noAccessHint:
      "Your account does not have permission to open this page. Ask an administrator for a role.",
    notFound: "Not found",
    notFoundHint: "There is no page at this address.",
    crashed: "Something went wrong",
    crashedHint: "The page could not be shown.",
    loadFailed: "This could not be loaded",

    // Lists
    listFailed: "The list could not be loaded",
    noMatches: "Nothing matches these filters",
    resetFilters: "Reset filters",
    reset: "Reset",
    anyOf: (filter: string) => `Any ${filter.toLowerCase()}`,
    columns: "Columns",
    actions: "Actions",
    actionsFor: (row: string) => `Actions for ${row}`,
    selectAll: "Select all rows on this page",
    selectRow: "Select this row",
    selected: (count: number) => `${count} selected`,
    selectedActions: "Actions for the selected rows",
    clearSelection: "Clear selection",
    total: (count: number) => `${count} total`,
    range: (from: number, to: number, total: number) => `${from}–${to} of ${total}`,
    rowsPerPage: "Rows per page",
    perPage: (count: number) => `${count} / page`,
    previousPage: "Previous page",
    nextPage: "Next page",
    refresh: "Refresh",
    refreshFailed: "Could not refresh",
    autoRefresh: "Refresh automatically",
    autoRefreshOff: "Off",
    autoRefreshEvery: (interval: string) => `Every ${interval}`,
    autoRefreshOn: (interval: string) => `Refreshes every ${interval}`,
    seconds: (count: number) => `${count} s`,
    minutes: (count: number) => `${count} min`,

    // createCrud. The name is that of one record, such as "supplier", and the title that of the list.
    newRecord: (name: string) => `New ${name}`,
    recordCreated: (name: string) => `${capitalize(name)} created`,
    recordSaved: (name: string) => `${capitalize(name)} saved`,
    untitled: (name: string) => `Untitled ${name}`,
    noRecords: (title: string) => `No ${title.toLowerCase()} yet`,
    edit: (row: string) => `Edit ${row}`,
    delete: "Delete",
    deleteNamed: (row: string) => `Delete ${row}`,
    confirmDelete: (row: string) => `Delete ${row}?`,
    confirmDeleteMany: (count: number, name: string, title: string) =>
      `Delete ${count === 1 ? `1 ${name}` : `${count} ${title.toLowerCase()}`}?`,
    cannotBeUndone: "This cannot be undone.",
    export: "Export",

    // Forms
    save: "Save",
    discardTitle: "Discard your changes?",
    discardHint: "They have not been saved.",
    keepEditing: "Keep editing",
    discard: "Discard",
    showPassword: "Show password",
    formatJson: "Format JSON",
    removeRow: (position: number) => `Remove row ${position}`,

    // Dates
    justNow: "just now",
    pickDate: "Pick a date",
    time: "Time",
    clear: "Clear",
    today: "Today",
    lastDays: (count: number) => `Last ${count} days`,
    dateRange: (filter: string, from: string, to: string) => `${filter}: ${from} to ${to}`,

    // Files and pictures
    uploading: "Uploading…",
    chooseImage: "Choose image",
    addImage: "Add",
    chooseFiles: "Choose files or drop them here",
    fileTooLarge: (name: string, limit: string) => `${name} is larger than ${limit}`,
    fileWrongType: (name: string) => `${name} is not a file of the right type`,
    tooManyFiles: (room: number) =>
      room === 1 ? "Only one more file fits" : `Only ${room} more files fit`,
    viewPicture: (name: string) => `View ${name}`,
    noPicture: (name: string) => `${name}: no picture`,
    pictureFailed: (name: string) => `${name}: the picture could not be loaded`,
    previous: "Previous",
    next: "Next",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",

    // Other parts
    copy: "Copy",
    copied: "Copied",
    empty: "(empty)",
    noData: "No data",
  },
};

export type Messages = typeof en.messages;
