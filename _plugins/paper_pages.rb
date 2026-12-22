require "bibtex"

module Jekyll
  # Enrich the editorial notes with the same BibTeX metadata used by Scholar.
  class PaperPages < Generator
    priority :high

    def generate(site)
      source = File.read(site.in_source_dir("_bibliography", "papers.bib"))
      entries = BibTeX.parse(source.sub(/\A---\s*---/, "")).entries
      guides = site.data.fetch("guides")
      guides.each do |key, guide|
        entry = entries.fetch(key)
        %i[title year abbr additional_info url arxiv howpublished abstract ab].each do |field|
          guide[field.to_s] = entry[field].to_s if entry[field]
        end
        guide["author_array"] = entry.author.map do |author|
          { "first" => author.first.to_s, "last" => author.last.to_s }
        end
        guide["pdf"] = entry[:arxiv] ? "https://arxiv.org/pdf/#{entry[:arxiv]}" : "/assets/pdf/#{entry[:pdf]}"
        guide["key"] = key
        guide["path"] = "/publications/#{guide['slug']}/"
        guide["intro"] = "/explainers/#{guide['slug']}/"

        { "paper" => "path", "explainer" => "intro" }.each do |layout, field|
          path = guide.fetch(field)
          page = PageWithoutAFile.new(site, site.source, path.delete_prefix("/"), "index.html")
          page.data.merge!("layout" => layout, "title" => guide["title"], "permalink" => path,
                           "description" => guide["summary"], "study" => guide)
          site.pages << page
        end
      end
    end
  end
end
