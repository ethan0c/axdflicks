# Connect axdflicks.com

This site uses GitHub Pages from `ethan0c/axdflicks`. The site is not live on the domain yet: it is served at `https://ethan0c.github.io/axdflicks/`. When the DNS below is in place, run `python3 tools/live.py on`, then commit and push. That adds the `CNAME` file and points every address on the site at `axdflicks.com`. `python3 tools/live.py off` undoes it. Earlier project notes list Namecheap as the registrar and Cloudflare as the DNS host. Check the domain's nameservers before editing records; if another DNS host is authoritative, make the same changes there.

## 1. Set up GitHub Pages

1. To protect the domain, open your GitHub **profile Settings → Pages → Add a domain**. Enter `axdflicks.com`, add the TXT record GitHub provides to the DNS host, and finish verification. Keep that TXT record in place.
2. In the repository, open **Settings → Pages**. Set **Build and deployment** to **Deploy from a branch**, with `main` and `/ (root)`.
3. Under **Custom domain**, enter `axdflicks.com` and save it if it is not already shown. Set the custom domain on GitHub before changing the site's DNS records.

GitHub documents both [custom domain setup](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) and [domain verification](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages).

## 2. Point DNS to GitHub

In **Cloudflare → DNS → Records**, add these records for `axdflicks.com`. Each address in the table is a separate record. Set the A, AAAA, and CNAME records to **DNS only** (grey cloud), so DNS answers show GitHub's addresses directly. [GitHub's current DNS values](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site#dns-records-for-your-custom-domain) are the source for this table; [Cloudflare explains proxy status](https://developers.cloudflare.com/dns/proxy-status/).

| Type | Name | Content |
| --- | --- | --- |
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| AAAA | `@` | `2606:50c0:8000::153` |
| AAAA | `@` | `2606:50c0:8001::153` |
| AAAA | `@` | `2606:50c0:8002::153` |
| AAAA | `@` | `2606:50c0:8003::153` |
| CNAME | `www` | `ethan0c.github.io` |

Remove old web records that conflict with these entries, such as a `www` CNAME to `ghs.googlehosted.com` or other A/AAAA records at `@`. If the old Google Sites setup still has a rule redirecting the root domain to `www`, remove that rule. Leave unrelated DNS records, such as email MX records and verification TXT records, alone. If Google Sites still claims the custom domain, remove it there after the new site is ready.

## 3. Check HTTPS and redirects

Wait for the DNS check in **GitHub → repository Settings → Pages** to succeed, then enable **Enforce HTTPS** when available. DNS and certificate changes can take up to 24 hours. GitHub should redirect `www.axdflicks.com` to the configured `axdflicks.com` address. See [GitHub's HTTPS guidance](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https).

You can check the records and both URLs with:

```sh
dig +short axdflicks.com A
dig +short axdflicks.com AAAA
dig +short www.axdflicks.com CNAME
curl -I https://axdflicks.com/
curl -I https://www.axdflicks.com/
```

## 4. Submit the sitemap

In Google Search Console, add `axdflicks.com` as a **Domain property** and verify it with the TXT record Google provides. Then submit `https://axdflicks.com/sitemap.xml` in **Sitemaps**. See Google's guides to [Domain properties](https://support.google.com/webmasters/answer/34592) and the [Sitemaps report](https://support.google.com/webmasters/answer/7451001).
