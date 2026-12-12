let limitKey = "github-repos-limit";
let allowedLimits = ["3", "5", "10"];

class GitHubRepos extends HTMLElement {

    static observedAttributes = ["limit"];

    connectedCallback() {
        this.user = this.getAttribute("user") || "piagooo";
        this.profileURL = "https://github.com/" + encodeURIComponent(this.user);
        this.repos = null;
        this.loading = false;

        this.replaceChildren();

        this.status = document.createElement("p");
        this.status.className = "status";
        this.status.setAttribute("role", "status");

        this.list = document.createElement("ul");
        this.list.className = "repo-list";

        this.retryButton = document.createElement("button");
        this.retryButton.type = "button";
        this.retryButton.textContent = "Try again";
        this.retryButton.hidden = true;
        this.retryButton.addEventListener("click", () => this.loadRepos());

        let profileLink = document.createElement("a");
        profileLink.href = this.profileURL;
        profileLink.textContent = "See all of my repositories on GitHub";
        let profileParagraph = document.createElement("p");
        profileParagraph.className = "profile-link";
        profileParagraph.append(profileLink);

        this.append(this.status, this.list, this.retryButton, profileParagraph);

        this.loadRepos();
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (name === "limit" && oldValue !== newValue && this.repos) {
            this.renderRepos();
        }
    }

    getLimit() {
        let limit = Number.parseInt(this.getAttribute("limit"), 10);
        return Number.isInteger(limit) && limit > 0 ? limit : 3;
    }

    setStatus(message, state) {
        this.status.textContent = message;
        this.status.dataset.state = state;
    }

    async loadRepos() {
        if (this.loading) {
            return;
        }
        this.loading = true;
        this.retryButton.hidden = true;
        this.setStatus("Loading repositories from GitHub…", "loading");

        try {
            let url = "https://api.github.com/users/" + encodeURIComponent(this.user) + "/repos?sort=pushed&per_page=10";
            let response = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });

            if (!response.ok) {
                throw new Error("GitHub responded with status " + response.status);
            }

            let data = await response.json();

            if (!Array.isArray(data)) {
                throw new Error("Unexpected response from GitHub");
            }

            this.repos = data.filter((repo) =>
                repo &&
                typeof repo.name === "string" &&
                typeof repo.html_url === "string" &&
                repo.html_url.startsWith("https://github.com/")
            );

            this.renderRepos();
        } catch (error) {
            console.warn(error);
            let keptOld = this.repos && this.repos.length > 0;
            this.setStatus(
                keptOld
                    ? "Couldn't refresh from GitHub. Showing the last list that loaded."
                    : "Sorry, GitHub couldn't be reached right now. You can try again or use the link below.",
                "error"
            );
            this.retryButton.hidden = false;
        } finally {
            this.loading = false;
        }
    }

    renderRepos() {
        let shown = this.repos.slice(0, this.getLimit());
        this.list.replaceChildren();

        for (let repo of shown) {
            let item = document.createElement("li");

            let link = document.createElement("a");
            link.href = repo.html_url;
            link.textContent = repo.name;

            let heading = document.createElement("h3");
            heading.append(link);
            item.append(heading);

            if (typeof repo.description === "string" && repo.description.trim() !== "") {
                let description = document.createElement("p");
                description.textContent = repo.description;
                item.append(description);
            }

            let details = [];
            if (typeof repo.language === "string") {
                details.push(repo.language);
            }
            let updated = new Date(repo.pushed_at);
            if (!Number.isNaN(updated.getTime())) {
                details.push("Updated " + updated.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }));
            }
            if (details.length > 0) {
                let meta = document.createElement("p");
                meta.className = "repo-meta";
                meta.textContent = details.join(" · ");
                item.append(meta);
            }

            this.list.append(item);
        }

        if (shown.length === 0) {
            this.setStatus("No public repositories yet.", "success");
        } else {
            this.setStatus("Showing " + shown.length + " of " + this.repos.length + " recent repositories.", "success");
        }
    }
}

customElements.define("github-repos", GitHubRepos);


let reposPanel = document.querySelector("github-repos");
let limitControls = document.getElementById("repo-controls");
let limitSelect = document.getElementById("repo-limit");

if (reposPanel && limitControls && limitSelect) {
    let savedLimit = null;
    try {
        savedLimit = localStorage.getItem(limitKey);
    } catch (error) {
        savedLimit = null;
    }

    let startLimit = allowedLimits.includes(savedLimit) ? savedLimit : "3";
    limitSelect.value = startLimit;
    reposPanel.setAttribute("limit", startLimit);
    limitControls.hidden = false;

    limitSelect.addEventListener("change", () => {
        let next = allowedLimits.includes(limitSelect.value) ? limitSelect.value : "3";
        reposPanel.setAttribute("limit", next);
        try {
            localStorage.setItem(limitKey, next);
        } catch (error) {
            console.warn("Couldn't save the repository count preference.");
        }
    });
}
