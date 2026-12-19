# Macht aus der offiziellen Adressliste eine kleine Ortsliste: Ort, Gemeinde, Postleitzahlen, Mittelpunkt.
require "csv"; require "json"
src, out = ARGV
orte = Hash.new { |h, k| h[k] = { la: 0.0, lo: 0.0, n: 0, p: Hash.new(0) } }
CSV.foreach(src, col_sep: ";", headers: true, encoding: "bom|utf-8") do |r|
  la, lo = r["lat_wgs84"].to_f, r["lon_wgs84"].to_f
  next if la.zero? || lo.zero?
  o = orte[[r["localite"], r["commune"]]]
  o[:la] += la; o[:lo] += lo; o[:n] += 1; o[:p][r["code_postal"]] += 1
end
liste = orte.map do |(name, gem), o|
  { o: name, g: gem, p: o[:p].keys.sort, la: (o[:la] / o[:n]).round(4), lo: (o[:lo] / o[:n]).round(4) }
end.sort_by { |x| x[:o] }
File.write(out, JSON.generate(liste))
puts "#{liste.size} Orte, #{liste.sum { |x| x[:p].size }} Postleitzahl-Zuordnungen, #{File.size(out) / 1024} KB"
