public class City {
    public String name;
    public String nameLower;
    public String lat;
    public String lng;
    public String country;

    public City(String name, String lat, String lng, String country) {
        this.name = name;
        this.nameLower = name.toLowerCase();
        this.lat = lat;
        this.lng = lng;
        this.country = country;
    }
}